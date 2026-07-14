import unittest
import json
import os
import sys

# Ensure backend directory is in path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import app, db, User, WorkerProfile, Category, Service, Booking

class KaamgarApiTestCase(unittest.TestCase):
    def setUp(self):
        # Configure app for testing
        app.config['TESTING'] = True
        app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
        self.client = app.test_client()

        with app.app_context():
            db.create_all()
            
            # Check or Seed mock category
            self.category = Category.query.filter_by(name="Electrician").first()
            if not self.category:
                self.category = Category(name="Electrician", icon_key="Zap", description="Electrician help")
                db.session.add(self.category)
                db.session.commit()

            # Check or Seed mock admin
            self.admin = User.query.filter_by(firebase_uid="admin_test_uid").first()
            if not self.admin:
                self.admin = User(firebase_uid="admin_test_uid", name="Test Admin", role="admin")
                db.session.add(self.admin)
            
            # Check or Seed mock customer
            self.customer = User.query.filter_by(firebase_uid="customer_test_uid").first()
            if not self.customer:
                self.customer = User(firebase_uid="customer_test_uid", name="Rahul Sharma", role="customer")
                db.session.add(self.customer)
            
            # Check or Seed mock worker user
            self.worker_user = User.query.filter_by(firebase_uid="worker_test_uid").first()
            if not self.worker_user:
                self.worker_user = User(firebase_uid="worker_test_uid", name="Amit Patel", role="worker")
                db.session.add(self.worker_user)
                db.session.commit()

            # Check or Seed mock worker profile
            self.worker_profile = WorkerProfile.query.filter_by(user_id=self.worker_user.id).first()
            if not self.worker_profile:
                self.worker_profile = WorkerProfile(
                    user_id=self.worker_user.id,
                    bio="Professional electrician",
                    kyc_status="pending",
                    is_online=True,
                    rating_avg=5.0,
                    jobs_completed=0,
                    years_experience=3
                )
                self.worker_profile.category_ids = [self.category.id]
                db.session.add(self.worker_profile)
                db.session.commit()

            # Check or Seed service
            self.service = Service.query.filter_by(worker_id=self.worker_profile.id, name="Ceiling Fan Repair").first()
            if not self.service:
                self.service = Service(
                    worker_id=self.worker_profile.id,
                    category_id=self.category.id,
                    name="Ceiling Fan Repair",
                    price=300.0,
                    unit="job"
                )
                db.session.add(self.service)
                db.session.commit()

            # Store IDs for tests
            self.category_id = self.category.id
            self.worker_id = self.worker_profile.id
            self.service_id = self.service.id

    def tearDown(self):
        with app.app_context():
            db.session.expire_all()
            db.session.remove()
            db.drop_all()

    def test_get_categories(self):
        """Test GET /api/categories fetches seeded categories"""
        response = self.client.get('/api/categories')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]['name'], 'Electrician')

    def test_get_workers_unverified_hidden(self):
        """Test GET /api/workers does not return unverified (kyc status 'pending') workers"""
        response = self.client.get(f'/api/workers?category_id={self.category_id}')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(len(data), 0)

    def test_admin_verify_worker(self):
        """Test POST /api/admin/workers/<id>/verify updates kyc verification and shows them in listing"""
        headers = {'X-Mock-Firebase-UID': 'admin_test_uid'}
        res_verify = self.client.post(
            f'/api/admin/workers/{self.worker_profile.id}/verify',
            headers=headers,
            data=json.dumps({'approved': True}),
            content_type='application/json'
        )
        self.assertEqual(res_verify.status_code, 200)
        
        # Verify kyc status is updated
        data_verify = json.loads(res_verify.data)
        self.assertEqual(data_verify['worker']['kyc_status'], 'verified')

        # Now GET /api/workers should return the verified worker
        res_workers = self.client.get(f'/api/workers?category_id={self.category_id}')
        self.assertEqual(res_workers.status_code, 200)
        data_workers = json.loads(res_workers.data)
        print("DEBUG WORKERS:", [w['user_details']['name'] for w in data_workers])
        self.assertEqual(len(data_workers), 1)

    def test_create_booking_unauthorized(self):
        """Test POST /api/bookings fails without authorization headers"""
        response = self.client.post(
            '/api/bookings',
            data=json.dumps({
                'worker_id': self.worker_id,
                'service_id': self.service_id,
                'scheduled_time': '2026-07-10 12:00',
                'address': 'Test address'
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 401)

    def test_create_booking_success(self):
        """Test POST /api/bookings succeeds with auth header"""
        headers = {'X-Mock-Firebase-UID': 'customer_test_uid'}
        response = self.client.post(
            '/api/bookings',
            headers=headers,
            data=json.dumps({
                'worker_id': self.worker_id,
                'service_id': self.service_id,
                'scheduled_time': '2026-07-10 12:00',
                'address': 'Test customer address'
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(data['status'], 'success')
        self.assertEqual(data['booking']['address'], 'Test customer address')
        self.assertEqual(data['booking']['amount'], 300.0)

if __name__ == '__main__':
    unittest.main()
