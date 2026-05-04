import sys
import os

# Add the parent directory to the path so we can import from app/
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SessionLocal, engine, Base
from app.models.user import User, RoleEnum
from app.models.notification import Notification, NotificationRole, UserNotification

# Create tables if they don't exist yet
Base.metadata.create_all(bind=engine)

# The 6 pre-seeded users — one per role except Manager which has two
SEED_USERS = [
    {"name": "Rafiul Islam",   "email": "rafiul@example.com",   "role": RoleEnum.Admin},
    {"name": "Nusrat Jahan",   "email": "nusrat@example.com",   "role": RoleEnum.Manager},
    {"name": "Tanvir Ahmed",   "email": "tanvir@example.com",   "role": RoleEnum.Editor},
    {"name": "Sumaiya Akter",  "email": "sumaiya@example.com",  "role": RoleEnum.Viewer},
    {"name": "Mahmudul Hasan", "email": "mahmudul@example.com", "role": RoleEnum.Support},
    {"name": "Farida Begum",   "email": "farida@example.com",   "role": RoleEnum.Manager},
]


def seed_database():
    database_session = SessionLocal()
    try:
        existing_user_count = database_session.query(User).count()

        # Skip seeding if users already exist to avoid duplicates
        if existing_user_count > 0:
            print("Database already seeded. Skipping.")
            return

        for user_data in SEED_USERS:
            new_user = User(**user_data)
            database_session.add(new_user)

        database_session.commit()
        print(f"Seeded {len(SEED_USERS)} users successfully.")

    finally:
        database_session.close()


if __name__ == "__main__":
    seed_database()
