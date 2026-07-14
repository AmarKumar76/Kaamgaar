import json
from app import app, db, User, WorkerProfile, Category, Service, Booking, Review

def seed_database():
    with app.app_context():
        # Clear existing data if there's any
        db.drop_all()
        db.create_all()

        print("Database schemas initialized.")

        # 1. Create service categories
        categories = [
            Category(name="Electrician", icon_key="Zap", description="Fan repair, short circuits, switch installation, and wiring."),
            Category(name="Plumber", icon_key="Droplet", description="Leaking taps, pipe installation, wash basin clog, and geyser repair."),
            Category(name="Salon Pro", icon_key="Sparkles", description="Facial, hair cut, waxing, makeup services at home."),
            Category(name="Carpenter", icon_key="Hammer", description="Furniture assembly, wardrobe repair, hinges fitting, and door locking."),
            Category(name="Mechanic", icon_key="Wrench", description="Two Wheeler checkup, car servicing, engine troubleshooting, and roadside help.")
        ]
        
        for cat in categories:
            db.session.add(cat)
        db.session.commit()
        print("Categories seeded successfully.")

        # 2. Add an Admin User
        admin_user = User(
            firebase_uid="admin_demo_uid",
            name="Platform Administrator",
            phone="+919876543210",
            email="admin@kaamgar.org",
            role="admin",
            profile_photo_url="https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=150"
        )
        db.session.add(admin_user)

        # 3. Add a Customer User
        customer_user = User(
            firebase_uid="customer_demo_uid",
            name="Rahul Sharma",
            phone="+919988776655",
            email="rahul.sharma@example.com",
            role="customer",
            profile_photo_url="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150"
        )
        db.session.add(customer_user)

        # 4. Add Workers
        # Worker 1: Verified Electrician
        electrician_user = User(
            firebase_uid="worker_elec_uid",
            name="Amit Patel",
            phone="+919012345678",
            email="amit.electric@example.com",
            role="worker",
            profile_photo_url="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=300"
        )
        db.session.add(electrician_user)
        db.session.commit() # committing because worker profile links to user.id

        electrician_profile = WorkerProfile(
            user_id=electrician_user.id,
            bio="Licensed commercial and residential electrician with 8 years of experience. Quick diagnostics and transparent rates.",
            service_area_radius_km=10.0,
            kyc_status="verified", # Instantly verified for demo
            kyc_doc_url="https://kaamgar.org/docs/kyc_amit.pdf",
            is_online=True,
            rating_avg=4.8,
            jobs_completed=142,
            years_experience=8
        )
        electrician_profile.category_ids = [1] # Electrician (id=1)
        db.session.add(electrician_profile)
        db.session.commit()

        # Services for Amit
        services_amit = [
            Service(worker_id=electrician_profile.id, category_id=1, name="Ceiling Fan Installation", price=299.0, unit="unit", notes="Standard installation of new ceiling fan. Fan not included."),
            Service(worker_id=electrician_profile.id, category_id=1, name="Short Circuit Inspection", price=499.0, unit="visit", notes="Full inspection of fuse panels, wiring shorts, and load calculation."),
            Service(worker_id=electrician_profile.id, category_id=1, name="Switchboard Replacement", price=199.0, unit="board", notes="Replacing modular/non-modular switchboards.")
        ]
        for s in services_amit:
            db.session.add(s)

        # Worker 2: Verified Plumber
        plumber_user = User(
            firebase_uid="worker_plumb_uid",
            name="Vijay Kumar",
            phone="+919123456789",
            email="vijay.plumb@example.com",
            role="worker",
            profile_photo_url="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&q=80&w=300"
        )
        db.session.add(plumber_user)
        db.session.commit()

        plumber_profile = WorkerProfile(
            user_id=plumber_user.id,
            bio="Expert plumber tackling everything from leaks to completely new bathroom fittings. Heavy duty equipment and clean work.",
            service_area_radius_km=15.0,
            kyc_status="verified",
            kyc_doc_url="https://kaamgar.org/docs/kyc_vijay.pdf",
            is_online=True,
            rating_avg=4.9,
            jobs_completed=98,
            years_experience=5
        )
        plumber_profile.category_ids = [2] # Plumber (id=2)
        db.session.add(plumber_profile)
        db.session.commit()

        # Services for Vijay
        services_vijay = [
            Service(worker_id=plumber_profile.id, category_id=2, name="Water Leakage Repair", price=149.0, unit="fixture", notes="Tackling standard pipeline leak or joint leaks."),
            Service(worker_id=plumber_profile.id, category_id=2, name="Clogged Drainage Cleaning", price=349.0, unit="drain", notes="Clearing complex clogs in washbasins, toilets, or kitchen sinks."),
            Service(worker_id=plumber_profile.id, category_id=2, name="Wash Basin Installation", price=799.0, unit="unit", notes="Excluding cost of the basin itself.")
        ]
        for s in services_vijay:
            db.session.add(s)

        # Worker 3: KYC Pending Salon Pro
        salon_user = User(
            firebase_uid="worker_salon_uid",
            name="Priya Sen",
            phone="+919234567890",
            email="priya.beauty@example.com",
            role="worker",
            profile_photo_url="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=300"
        )
        db.session.add(salon_user)
        db.session.commit()

        salon_profile = WorkerProfile(
            user_id=salon_user.id,
            bio="Professional salon makeup artist with 4 years at top premium spas. Delivering salon-quality facial and massage treatments directly at your home.",
            service_area_radius_km=12.0,
            kyc_status="pending", # Admin must verify!
            kyc_doc_url="https://kaamgar.org/docs/kyc_priya.pdf",
            is_online=True,
            rating_avg=4.7,
            jobs_completed=37,
            years_experience=4
        )
        salon_profile.category_ids = [3] # Salon Pro (id=3)
        db.session.add(salon_profile)
        db.session.commit()

        services_priya = [
            Service(worker_id=salon_profile.id, category_id=3, name="Premium Herbal Facial", price=899.0, unit="service", notes="Includes full extraction, massaging, and clay mask application."),
            Service(worker_id=salon_profile.id, category_id=3, name="Hair Trim & Styling", price=450.0, unit="person", notes="Standard sizing/lengths trimming for ladies.")
        ]
        for s in services_priya:
            db.session.add(s)

        # 5. Commit all worker profiles and services
        db.session.commit()

        # 6. Add some mock bookings and reviews
        # A completed electrician booking that has a review
        booking = Booking(
            customer_id=customer_user.id,
            worker_id=electrician_profile.id,
            service_id=services_amit[0].id, # ceiling fan installation
            status="completed",
            scheduled_time="2026-07-08 14:00",
            address="Apartment 402, Sunshine Heights, Bangalore",
            amount=services_amit[0].price
        )
        db.session.add(booking)
        db.session.commit()

        review = Review(
            booking_id=booking.id,
            rating=5,
            comment="Amit arrived exactly on time and finished installing the fan within 20 minutes. Very professional and polite!"
        )
        db.session.add(review)

        # Another completed plumber booking that has a review
        booking2 = Booking(
            customer_id=customer_user.id,
            worker_id=plumber_profile.id,
            service_id=services_vijay[0].id,
            status="completed",
            scheduled_time="2026-07-06 11:30",
            address="Flat 10B, Green Glen Layout, Bangalore",
            amount=services_vijay[0].price
        )
        db.session.add(booking2)
        db.session.commit()

        review2 = Review(
            booking_id=booking2.id,
            rating=4,
            comment="Excellent leakage cleanup. Rates were transparent as listed. Satisfied with the service."
        )
        db.session.add(review2)

        # A pending booking for the plumber
        booking3 = Booking(
            customer_id=customer_user.id,
            worker_id=plumber_profile.id,
            service_id=services_vijay[1].id,
            status="pending",
            scheduled_time="2026-07-10 16:30",
            address="HSR Layout, Sector 3, Bangalore",
            amount=services_vijay[1].price
        )
        db.session.add(booking3)

        db.session.commit()
        print("Database seeded with sample users, workers, categories, services, reviews, and bookings.")

if __name__ == '__main__':
    seed_database()
