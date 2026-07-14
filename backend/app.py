import os
from flask import Flask, request, jsonify, g
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_socketio import SocketIO, emit, join_room
from datetime import datetime
import json

app = Flask(__name__)
# Enable CORS for React frontend running locally
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)
app.config['SECRET_KEY'] = 'kaamgar_secret_key_123'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///kaamgar.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# --- DATABASE MODELS ---

class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    firebase_uid = db.Column(db.String(100), unique=True, nullable=False)
    name = db.Column(db.String(120), nullable=True)
    phone = db.Column(db.String(20), nullable=True)
    email = db.Column(db.String(120), nullable=True)
    role = db.Column(db.String(20), default='customer') # customer, worker, admin
    profile_photo_url = db.Column(db.String(300), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    worker_profile = db.relationship('WorkerProfile', uselist=False, backref='user', cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'firebase_uid': self.firebase_uid,
            'name': self.name,
            'phone': self.phone,
            'email': self.email,
            'role': self.role,
            'profile_photo_url': self.profile_photo_url,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class WorkerProfile(db.Model):
    __tablename__ = 'worker_profiles'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), unique=True, nullable=False)
    bio = db.Column(db.Text, nullable=True)
    service_area_radius_km = db.Column(db.Float, default=15.0)
    kyc_status = db.Column(db.String(20), default='pending') # pending, verified, rejected
    kyc_doc_url = db.Column(db.String(300), nullable=True)
    is_online = db.Column(db.Boolean, default=False)
    rating_avg = db.Column(db.Float, default=5.0)
    jobs_completed = db.Column(db.Integer, default=0)
    years_experience = db.Column(db.Integer, default=0)
    category_ids_json = db.Column(db.String(200), default='[]') # stored as JSON list of category IDs

    @property
    def category_ids(self):
        try:
            return json.loads(self.category_ids_json)
        except Exception:
            return []

    @category_ids.setter
    def category_ids(self, val):
        self.category_ids_json = json.dumps(val)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'bio': self.bio,
            'service_area_radius_km': self.service_area_radius_km,
            'kyc_status': self.kyc_status,
            'kyc_doc_url': self.kyc_doc_url,
            'is_online': self.is_online,
            'rating_avg': self.rating_avg,
            'jobs_completed': self.jobs_completed,
            'years_experience': self.years_experience,
            'category_ids': self.category_ids,
            'user_details': self.user.to_dict() if self.user else None
        }

class Category(db.Model):
    __tablename__ = 'categories'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    icon_key = db.Column(db.String(50), nullable=False)
    description = db.Column(db.String(250), nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'icon_key': self.icon_key,
            'description': self.description
        }

class Service(db.Model):
    __tablename__ = 'services'
    id = db.Column(db.Integer, primary_key=True)
    worker_id = db.Column(db.Integer, db.ForeignKey('worker_profiles.id'), nullable=False)
    category_id = db.Column(db.Integer, db.ForeignKey('categories.id'), nullable=False)
    name = db.Column(db.String(150), nullable=False)
    price = db.Column(db.Float, nullable=False)
    unit = db.Column(db.String(50), default='job') # job, hour, visit
    notes = db.Column(db.Text, nullable=True)

    category = db.relationship('Category', backref='services')

    def to_dict(self):
        return {
            'id': self.id,
            'worker_id': self.worker_id,
            'category_id': self.category_id,
            'category_name': self.category.name if self.category else '',
            'name': self.name,
            'price': self.price,
            'unit': self.unit,
            'notes': self.notes
        }

class Booking(db.Model):
    __tablename__ = 'bookings'
    id = db.Column(db.Integer, primary_key=True)
    customer_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    worker_id = db.Column(db.Integer, db.ForeignKey('worker_profiles.id'), nullable=False)
    service_id = db.Column(db.Integer, db.ForeignKey('services.id'), nullable=False)
    # pending, accepted, on_the_way, in_progress, completed, cancelled
    status = db.Column(db.String(30), default='pending')
    scheduled_time = db.Column(db.String(100), nullable=False)
    address = db.Column(db.String(300), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    customer = db.relationship('User', foreign_keys=[customer_id], backref='bookings_as_customer')
    worker = db.relationship('WorkerProfile', backref='bookings_as_worker')
    service = db.relationship('Service', backref='bookings')

    def to_dict(self):
        return {
            'id': self.id,
            'customer_id': self.customer_id,
            'customer_details': self.customer.to_dict() if self.customer else None,
            'worker_id': self.worker_id,
            'worker_details': self.worker.to_dict() if self.worker else None,
            'service_id': self.service_id,
            'service_details': self.service.to_dict() if self.service else None,
            'status': self.status,
            'scheduled_time': self.scheduled_time,
            'address': self.address,
            'amount': self.amount,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Review(db.Model):
    __tablename__ = 'reviews'
    id = db.Column(db.Integer, primary_key=True)
    booking_id = db.Column(db.Integer, db.ForeignKey('bookings.id'), unique=True, nullable=False)
    rating = db.Column(db.Integer, nullable=False) # 1-5
    comment = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    booking = db.relationship('Booking', backref=db.backref('review', uselist=False))

    def to_dict(self):
        return {
            'id': self.id,
            'booking_id': self.booking_id,
            'rating': self.rating,
            'comment': self.comment,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Payment(db.Model):
    __tablename__ = 'payments'
    id = db.Column(db.Integer, primary_key=True)
    booking_id = db.Column(db.Integer, db.ForeignKey('bookings.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='pending') # pending, paid, refunded
    razorpay_txn_id = db.Column(db.String(100), nullable=True)
    paid_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'booking_id': self.booking_id,
            'amount': self.amount,
            'status': self.status,
            'razorpay_txn_id': self.razorpay_txn_id,
            'paid_at': self.paid_at.isoformat() if self.paid_at else None
        }

class ChatMessage(db.Model):
    __tablename__ = 'chat_messages'
    id = db.Column(db.Integer, primary_key=True)
    booking_id = db.Column(db.Integer, db.ForeignKey('bookings.id'), nullable=False)
    sender_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    message = db.Column(db.Text, nullable=False)
    sent_at = db.Column(db.DateTime, default=datetime.utcnow)

    sender = db.relationship('User', backref='sent_messages')

    def to_dict(self):
        return {
            'id': self.id,
            'booking_id': self.booking_id,
            'sender_id': self.sender_id,
            'sender_name': self.sender.name if self.sender else 'User',
            'sender_role': self.sender.role if self.sender else '',
            'message': self.message,
            'sent_at': self.sent_at.isoformat() if self.sent_at else None
        }


# --- AUTH DECORATOR ---
# Supports Firebase verification header or Mock auth token for local verification checks.

def require_auth(f):
    from functools import wraps
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        # Support X-Mock-Firebase-UID header for easy development/testing
        mock_uid = request.headers.get('X-Mock-Firebase-UID')
        if mock_uid:
            user = User.query.filter_by(firebase_uid=mock_uid).first()
            if not user:
                # Automatically create the mock user if it doesn't exist
                user = User(firebase_uid=mock_uid, name=f"Mock User ({mock_uid})", role='customer')
                db.session.add(user)
                db.session.commit()
            g.current_user = user
            return f(*args, **kwargs)

        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(' ')[1]

        if not token:
            return jsonify({'message': 'Authorization token is missing!'}), 401

        # Real Firebase token validation logic here:
        # In a real environment, we'd do:
        # from firebase_admin import auth
        # decoded_token = auth.verify_id_token(token)
        # uid = decoded_token['uid']
        # But for development/verification ease, we can verify if the token matches a firebase_uid
        # or matches our mock prefix. We treat the Bearer token as the firebase_uid directly
        # if firebase is not running in production mode.
        uid = token # Treat Bearer token as uid in mock environments
        
        user = User.query.filter_by(firebase_uid=uid).first()
        if not user:
            # Create user dynamically
            user = User(firebase_uid=uid, name=f"User {uid[:6]}", role='customer')
            db.session.add(user)
            db.session.commit()

        g.current_user = user
        return f(*args, **kwargs)
    return decorated


# --- API ROUTES ---

@app.route('/api/auth/sync', methods=['POST'])
@require_auth
def auth_sync():
    data = request.get_json() or {}
    user = g.current_user
    
    # Sync name and role if passed
    if 'name' in data and data['name']:
        user.name = data['name']
    if 'phone' in data and data['phone']:
        user.phone = data['phone']
    if 'email' in data and data['email']:
        user.email = data['email']
    if 'role' in data and data['role'] in ['customer', 'worker', 'admin']:
        user.role = data['role']
        
    db.session.commit()

    # If the user is a worker and does not have a worker profile, link one
    if user.role == 'worker':
        profile = WorkerProfile.query.filter_by(user_id=user.id).first()
        if not profile:
            profile = WorkerProfile(
                user_id=user.id,
                bio="Professional service partner.",
                kyc_status='pending', # Starts as pending KYC
                is_online=True,
                rating_avg=5.0,
                jobs_completed=0,
                years_experience=1,
                category_ids=[1] # Default to first category
            )
            db.session.add(profile)
            db.session.commit()

    return jsonify({
        'status': 'success',
        'user': user.to_dict(),
        'worker_profile': user.worker_profile.to_dict() if user.worker_profile else None
    })

@app.route('/api/categories', methods=['GET'])
def get_categories():
    categories = Category.query.all()
    return jsonify([c.to_dict() for c in categories])

@app.route('/api/workers', methods=['GET'])
def get_workers():
    category_id = request.args.get('category_id', type=int)
    rating_min = request.args.get('rating_min', type=float, default=0.0)
    search_query = request.args.get('q', '')

    query = WorkerProfile.query.join(User)
    
    # Filter by KYC status: Only return verified workers unless it's for admin queues
    query = query.filter(WorkerProfile.kyc_status == 'verified')

    workers = query.all()
    results = []
    
    for w in workers:
        # Filter by category if specified
        if category_id and category_id not in w.category_ids:
            continue
        
        # Filter by minimum rating
        if w.rating_avg < rating_min:
            continue
            
        # Filter by search string
        if search_query:
            q = search_query.lower()
            name_match = w.user.name and q in w.user.name.lower()
            bio_match = w.bio and q in w.bio.lower()
            if not (name_match or bio_match):
                continue
                
        results.append(w.to_dict())

    return jsonify(results)

@app.route('/api/workers/<int:worker_id>', methods=['GET'])
def get_worker_detail(worker_id):
    worker = WorkerProfile.query.get_or_404(worker_id)
    # Get reviews for this worker's bookings
    bookings = Booking.query.filter_by(worker_id=worker.id).all()
    reviews = []
    for b in bookings:
        review = Review.query.filter_by(booking_id=b.id).first()
        if review:
            reviews.append({
                'id': review.id,
                'customer_name': b.customer.name,
                'rating': review.rating,
                'comment': review.comment,
                'created_at': review.created_at.isoformat()
            })
            
    services = Service.query.filter_by(worker_id=worker.id).all()

    return jsonify({
        'profile': worker.to_dict(),
        'services': [s.to_dict() for s in services],
        'reviews': reviews
    })

@app.route('/api/workers/<int:worker_id>/services', methods=['GET'])
def get_worker_services(worker_id):
    services = Service.query.filter_by(worker_id=worker_id).all()
    return jsonify([s.to_dict() for s in services])

@app.route('/api/bookings', methods=['POST'])
@require_auth
def create_booking():
    data = request.get_json() or {}
    worker_id = data.get('worker_id')
    service_id = data.get('service_id')
    scheduled_time = data.get('scheduled_time')
    address = data.get('address')
    
    if not (worker_id and service_id and scheduled_time and address):
        return jsonify({'message': 'Missing booking details'}), 400

    service = Service.query.get_or_404(service_id)
    
    booking = Booking(
        customer_id=g.current_user.id,
        worker_id=worker_id,
        service_id=service_id,
        status='pending',
        scheduled_time=scheduled_time,
        address=address,
        amount=service.price
    )
    db.session.add(booking)
    db.session.commit()

    # Emit socket event for real-time status update to worker
    socketio.emit(f"new_booking_request_{worker_id}", booking.to_dict(), to=None)

    return jsonify({
        'status': 'success',
        'booking': booking.to_dict()
    })

@app.route('/api/bookings/<int:booking_id>', methods=['GET'])
@require_auth
def get_booking(booking_id):
    booking = Booking.query.get_or_404(booking_id)
    # Ensure current user is either customer or worker for this booking
    if g.current_user.id != booking.customer_id and g.current_user.id != booking.worker.user_id:
        return jsonify({'message': 'Access denied'}), 403
    return jsonify(booking.to_dict())

@app.route('/api/bookings/<int:booking_id>', methods=['PATCH'])
@require_auth
def update_booking_status(booking_id):
    booking = Booking.query.get_or_404(booking_id)
    data = request.get_json() or {}
    new_status = data.get('status')
    
    allowed = ['pending', 'accepted', 'on_the_way', 'in_progress', 'completed', 'cancelled']
    if not new_status or new_status not in allowed:
        return jsonify({'message': 'Invalid status'}), 400

    old_status = booking.status
    booking.status = new_status

    if new_status == 'completed':
        # Increase job counters
        booking.worker.jobs_completed += 1
        
    db.session.commit()

    # Notify rooms in real-time
    socketio.emit(f"booking_status_updated_{booking.id}", {
        'booking_id': booking.id,
        'old_status': old_status,
        'new_status': new_status,
        'booking': booking.to_dict()
    })

    return jsonify({
        'status': 'success',
        'booking': booking.to_dict()
    })

@app.route('/api/bookings/me', methods=['GET'])
@require_auth
def get_my_bookings():
    user = g.current_user
    if user.role == 'worker' and user.worker_profile:
        bookings = Booking.query.filter_by(worker_id=user.worker_profile.id).order_by(Booking.created_at.desc()).all()
    else:
        bookings = Booking.query.filter_by(customer_id=user.id).order_by(Booking.created_at.desc()).all()
    return jsonify([b.to_dict() for b in bookings])

@app.route('/api/reviews', methods=['POST'])
@require_auth
def submit_review():
    data = request.get_json() or {}
    booking_id = data.get('booking_id')
    rating = data.get('rating')
    comment = data.get('comment', '')

    if not booking_id or not rating or rating < 1 or rating > 5:
        return jsonify({'message': 'Invalid rating details'}), 400

    booking = Booking.query.get_or_404(booking_id)
    if booking.customer_id != g.current_user.id:
        return jsonify({'message': 'Access denied'}), 403

    existing = Review.query.filter_by(booking_id=booking_id).first()
    if existing:
        return jsonify({'message': 'Review already submitted'}), 400

    review = Review(
        booking_id=booking_id,
        rating=rating,
        comment=comment
    )
    db.session.add(review)

    # Recalculate average rating for worker
    worker = booking.worker
    reviews = Review.query.join(Booking).filter(Booking.worker_id == worker.id).all()
    total_rating = sum([r.rating for r in reviews]) + rating
    count = len(reviews) + 1
    worker.rating_avg = round(total_rating / count, 1)

    db.session.commit()

    return jsonify({
        'status': 'success',
        'review': review.to_dict(),
        'new_rating_avg': worker.rating_avg
    })

@app.route('/api/payments/create-order', methods=['POST'])
@require_auth
def create_payment_order():
    data = request.get_json() or {}
    booking_id = data.get('booking_id')
    
    booking = Booking.query.get_or_404(booking_id)
    
    # Store simulated payment
    payment = Payment(
        booking_id=booking_id,
        amount=booking.amount,
        status='paid', # Set to paid automatically for simulated checkout
        razorpay_txn_id=f"pay_mock_{booking_id}_{int(datetime.utcnow().timestamp())}"
    )
    db.session.add(payment)
    db.session.commit()
    
    return jsonify({
        'status': 'success',
        'payment': payment.to_dict()
    })

# --- ADMIN API ENDPOINTS ---

@app.route('/api/admin/workers/pending', methods=['GET'])
@require_auth
def get_pending_workers():
    # Verify current user is admin
    if g.current_user.role != 'admin':
        return jsonify({'message': 'Requires admin privileges'}), 403
    
    pending_workers = WorkerProfile.query.filter_by(kyc_status='pending').all()
    return jsonify([w.to_dict() for w in pending_workers])

@app.route('/api/admin/workers/<int:worker_profile_id>/verify', methods=['POST'])
@require_auth
def verify_worker(worker_profile_id):
    if g.current_user.role != 'admin':
        return jsonify({'message': 'Requires admin privileges'}), 403
        
    data = request.get_json() or {}
    approved = data.get('approved', True)

    worker = WorkerProfile.query.get_or_404(worker_profile_id)
    worker.kyc_status = 'verified' if approved else 'rejected'
    db.session.commit()

    return jsonify({
        'status': 'success',
        'worker': worker.to_dict()
    })


# --- REAL-TIME CHAT EVENTS ---

@socketio.on('join')
def on_join(data):
    booking_id = data.get('booking_id')
    if booking_id:
        room = f"booking_{booking_id}"
        join_room(room)
        print(f"User joined room: {room}")

@socketio.on('message')
def handle_message(data):
    booking_id = data.get('booking_id')
    sender_id = data.get('sender_id')
    message_text = data.get('message')

    if not booking_id or not sender_id or not message_text:
        return

    # Persist message
    msg = ChatMessage(
        booking_id=booking_id,
        sender_id=sender_id,
        message=message_text
    )
    db.session.add(msg)
    db.session.commit()

    room = f"booking_{booking_id}"
    emit('message', msg.to_dict(), to=room)


# --- INITIALIZE DATABASE ---
def create_db_tables():
    with app.app_context():
        db.create_all()
        print("Database tables created successfully!")


if __name__ == '__main__':
    create_db_tables()
    # Runs the web server on local port 5000
    socketio.run(app, host='0.0.0.0', port=5000, debug=True, allow_unsafe_werkzeug=True)
