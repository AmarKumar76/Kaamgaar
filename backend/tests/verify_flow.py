import json
import urllib.request
import urllib.error

API_URL = 'http://localhost:5000/api'

def make_request(path, method='GET', data=None, headers=None):
    url = f"{API_URL}{path}"
    req_headers = {'Content-Type': 'application/json'}
    if headers:
        req_headers.update(headers)
        
    req_data = None
    if data:
        req_data = json.dumps(data).encode('utf-8')
        
    req = urllib.request.Request(url, data=req_data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.loads(res.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode('utf-8'))
    except Exception as e:
        return 0, str(e)

def run_integration_verification():
    print("--- STARTING KAAMGAR BACKEND BUSINESS LOGIC VERIFICATION ---")
    
    # 1. Sync Customer (Rahul Sharma)
    print("\n1. Syncing Customer account (Rahul Sharma)...")
    c_status, c_res = make_request('/auth/sync', 'POST', {'role': 'customer'}, {'X-Mock-Firebase-UID': 'customer_demo_uid'})
    assert c_status == 200, f"Customer sync failed: {c_res}"
    print(f"OK Success! Customer synchronized. DB User ID: {c_res['user']['id']}")
    customer_db_id = c_res['user']['id']

    # 2. Check Categories Listing
    print("\n2. Fetching Service Categories...")
    cat_status, cat_res = make_request('/categories')
    assert cat_status == 200, f"Fetch categories failed: {cat_res}"
    print(f"OK Success! Found {len(cat_res)} categories. Top category: {cat_res[0]['name']}")
    elec_cat_id = cat_res[0]['id']

    # 3. Check Workers List (Unverified check - Priya Sen)
    # Priya Sen is category_id=3 (Salon Pro) and starts as pending KYC verification in SQLite
    print("\n3. Testing unverified workers isolation...")
    work_status, work_res = make_request(f'/workers?category_id=3')
    assert work_status == 200
    # verify that Priya Sen is NOT visible in public search as she is pending KYC
    priya_in_search = any(w['user_details']['name'] == 'Priya Sen' for w in work_res)
    assert not priya_in_search, "Priya Sen should not appear in search results because KYC is not verified"
    print("OK Success! Unverified worker does not appear in public searches.")

    # 4. Fetch Pending Workers Listing as Admin
    print("\n4. Checking Admin KYC verification queue...")
    admin_hdr = {'X-Mock-Firebase-UID': 'admin_demo_uid'}
    pend_status, pend_res = make_request('/admin/workers/pending', headers=admin_hdr)
    assert pend_status == 200, f"KYC queue failed: {pend_res}"
    priya_profile = next((w for w in pend_res if w['user_details']['name'] == 'Priya Sen'), None)
    assert priya_profile, "Priya Sen must be inside the pending KYC verification queue"
    priya_profile_id = priya_profile['id']
    print(f"OK Success! Priya Sen found in admin queue. Profile ID: {priya_profile_id}")

    # 5. Approve Priya Sen KYC as Admin
    print("\n5. Administrator verifying Priya Sen...")
    verify_status, verify_res = make_request(f'/admin/workers/{priya_profile_id}/verify', 'POST', {'approved': True}, headers=admin_hdr)
    assert verify_status == 200, f"KYC approval failed: {verify_res}"
    assert verify_res['worker']['kyc_status'] == 'verified', "Priya Sen KYC status should be updated to verified"
    print("OK Success! Worker marked verified.")

    # 6. Check Workers List Again (Priya Sen should now be visible)
    print("\n6. Checking public search results after verification...")
    work_status2, work_res2 = make_request(f'/workers?category_id=3')
    assert work_status2 == 200
    priya_profile_visible = next((w for w in work_res2 if w['user_details']['name'] == 'Priya Sen'), None)
    assert priya_profile_visible, "Priya Sen should now be visible in category search"
    print(f"OK Success! Priya Sen is now visible in search results and carries a Verified rating of {priya_profile_visible['rating_avg']}.")

    # 7. Customer book a service from verified Electrician (Amit Patel - worker_elec_uid)
    # Fetch Amit profile detail to choose service
    print("\n7. Customer browsing Amit Patel profile details...")
    cust_hdr = {'X-Mock-Firebase-UID': 'customer_demo_uid'}
    amit_status, amit_res = make_request('/workers/3') # Amit has ID 3 in seeded database (or check workers list)
    assert amit_status == 200, "Failed to load Amit Patel profile"
    amit_services = amit_res['services']
    fan_service = next((s for s in amit_services if 'Ceiling Fan' in s['name']), None)
    assert fan_service, "Ceiling fanfare service should exist"
    print(f"OK Chosen Service: {fan_service['name']} costing {fan_service['price']}")

    # 8. Create Order and submit booking
    print("\n8. Submitting simulated checkout booking request...")
    booking_payload = {
        'worker_id': amit_res['profile']['id'],
        'service_id': fan_service['id'],
        'scheduled_time': '2026-07-15 10:00 AM',
        'address': 'Apartment 902, Pearl Crest, Bangalore'
    }
    book_status, book_res = make_request('/bookings', 'POST', booking_payload, headers=cust_hdr)
    assert book_status == 200, f"Booking creation failed: {book_res}"
    booking_id = book_res['booking']['id']
    print(f"OK Success! Booking created. Booking ID: {booking_id}")

    # 9. Verify worker receives request
    print("\n9. Worker active bookings queue check...")
    work_hdr = {'X-Mock-Firebase-UID': 'worker_elec_uid'}
    mybook_status, mybook_res = make_request('/bookings/me', headers=work_hdr)
    assert mybook_status == 200
    my_booking = next((b for b in mybook_res if b['id'] == booking_id), None)
    assert my_booking, "New booking must appear in the worker's roster"
    assert my_booking['status'] == 'pending', "Booking should initially be pending"
    print("OK Success! Worker has the request in 'pending' status.")

    # 10. Worker moves status accepted -> on_the_way -> in_progress -> completed
    print("\n10. Advancing job status logs...")
    for next_s in ['accepted', 'on_the_way', 'in_progress', 'completed']:
        s_status, s_res = make_request(f'/bookings/{booking_id}', 'PATCH', {'status': next_s}, headers=work_hdr)
        assert s_status == 200
        assert s_res['booking']['status'] == next_s, f"Failed to advance to {next_s}"
        print(f"  -> Booking updated to: {next_s}")

    # 11. Customer submits a Review
    print("\n11. Customer rating the completed service...")
    rev_payload = {
        'booking_id': booking_id,
        'rating': 5,
        'comment': 'Excellent fan repair. Quick and highly professional!'
    }
    rev_status, rev_res = make_request('/reviews', 'POST', rev_payload, headers=cust_hdr)
    assert rev_status == 200, f"Review submission failed: {rev_res}"
    print(f"OK Success! Review posted. Worker rating updated to: {rev_res['new_rating_avg']} *")

    print("\n--- ALL BACKEND INTEGRATION FLOWS SUCCESSFULLY VERIFIED! ---")

if __name__ == '__main__':
    run_integration_verification()
