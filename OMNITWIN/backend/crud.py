import json
import hashlib
import secrets
from datetime import datetime
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from models import User, Asset, DatasetRecord, AnalysisRecordModel, BearingFeatureModel, ReportRecordModel


# --------------------------------------------------
# Password Hashing & Security Helpers
# --------------------------------------------------

def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return f"{salt}${key.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        if not stored_hash or "$" not in stored_hash:
            return False
        salt, key = stored_hash.split("$")
        check_key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
        return secrets.compare_digest(key, check_key.hex())
    except Exception:
        return False


# --------------------------------------------------
# User & Authentication Operations
# --------------------------------------------------

def get_user_by_email(db: Session, email: str) -> Optional[User]:
    if db is None:
        return None
    try:
        return db.query(User).filter(User.email == email.strip().lower()).first()
    except Exception as e:
        print(f"[WARNING] Error finding user by email: {e}")
        return None


def create_user(
    db: Session,
    email: str,
    full_name: str,
    password: str,
    role: str = "engineer"
) -> Optional[User]:
    if db is None:
        return None
    try:
        user = User(
            email=email.strip().lower(),
            full_name=full_name.strip(),
            hashed_password=hash_password(password),
            role=role,
            is_active=True,
            created_at=datetime.utcnow()
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user
    except Exception as e:
        db.rollback()
        print(f"[WARNING] Error creating user: {e}")
        return None


def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
    if db is None:
        return None
    try:
        user = get_user_by_email(db, email)
        if not user or not user.is_active:
            return None
        if verify_password(password, user.hashed_password):
            user.last_login = datetime.utcnow()
            db.commit()
            return user
        return None
    except Exception as e:
        print(f"[WARNING] Error during authentication: {e}")
        return None


def seed_default_admin(db: Session):
    """
    Ensures a default admin user exists on startup.
    """
    if db is None:
        return
    try:
        admin_email = "admin@omnitwin.ai"
        existing = db.query(User).filter(User.email == admin_email).first()
        if not existing:
            print("[INFO] Seeding default admin user: admin@omnitwin.ai")
            admin_user = User(
                email=admin_email,
                full_name="System Administrator",
                hashed_password=hash_password("Admin@123"),
                role="admin",
                is_active=True,
                created_at=datetime.utcnow()
            )
            db.add(admin_user)
            db.commit()
            print("[OK] Default admin user seeded successfully.")
    except Exception as e:
        db.rollback()
        print(f"[NOTICE] Seed admin: {e}")


def get_all_users(db: Session) -> List[Dict[str, Any]]:
    if db is None:
        return []
    try:
        users = db.query(User).order_by(User.created_at.desc()).all()
        return [
            {
                "id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role,
                "is_active": u.is_active,
                "created_at": u.created_at.strftime("%Y-%m-%d %H:%M:%S") if u.created_at else "",
                "last_login": u.last_login.strftime("%Y-%m-%d %H:%M:%S") if u.last_login else None
            }
            for u in users
        ]
    except Exception as e:
        print(f"[WARNING] Error fetching users: {e}")
        return []


# --------------------------------------------------
# Dataset Operations
# --------------------------------------------------

def save_dataset_record(
    db: Session,
    dataset_id: str,
    filename: str,
    sampling_rate: float = 12000.0,
    motor_load_hp: Optional[float] = None,
    drive_samples: Optional[int] = None,
    fan_samples: Optional[int] = None,
    drive_dominant_freq: Optional[float] = None,
    fan_dominant_freq: Optional[float] = None,
    drive_dominant_amp: Optional[float] = None,
    fan_dominant_amp: Optional[float] = None,
    storage_path: Optional[str] = None,
) -> Optional[DatasetRecord]:
    if db is None:
        return None
    try:
        record = DatasetRecord(
            dataset_id=dataset_id,
            filename=filename,
            sampling_rate=sampling_rate,
            motor_load_hp=motor_load_hp,
            drive_samples=drive_samples,
            fan_samples=fan_samples,
            drive_dominant_freq=drive_dominant_freq,
            fan_dominant_freq=fan_dominant_freq,
            drive_dominant_amp=drive_dominant_amp,
            fan_dominant_amp=fan_dominant_amp,
            storage_path=storage_path,
            created_at=datetime.utcnow()
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return record
    except Exception as e:
        db.rollback()
        print(f"[WARNING] Error saving dataset record to DB: {e}")
        return None


# --------------------------------------------------
# Analysis & Feature Operations
# --------------------------------------------------

def save_analysis_record(
    db: Session,
    analysis_id: str,
    dataset_id: str,
    filename: str,
    bearings_data: Dict[str, Any],
    pdf_report_path: Optional[str] = None,
) -> Optional[AnalysisRecordModel]:
    if db is None:
        return None
    try:
        # Determine overall status (Fault > Warning > Healthy)
        overall_status = "Healthy"
        for _, b_data in bearings_data.items():
            st = b_data.get("status")
            if st == "Fault":
                overall_status = "Fault"
                break
            elif st == "Warning":
                overall_status = "Warning"

        analysis_rec = AnalysisRecordModel(
            analysis_id=analysis_id,
            dataset_id=dataset_id,
            filename=filename,
            overall_status=overall_status,
            pdf_report_path=pdf_report_path,
            created_at=datetime.utcnow()
        )
        db.add(analysis_rec)
        db.flush()

        # Save driveEnd and fanEnd bearing features
        for pos_key, b_data in bearings_data.items():
            features = b_data.get("features", {})
            shap_dict = b_data.get("shapValues", {})

            bearing_feat = BearingFeatureModel(
                analysis_id=analysis_id,
                position=pos_key,
                status=b_data.get("status", "Healthy"),
                confidence=float(b_data.get("confidence", 0.0)),
                fault_type=b_data.get("faultType", "Normal"),
                anomaly_score=float(b_data.get("anomalyScore", 0.0)),
                anomaly_percentage=float(b_data.get("anomalyPercentage", 0.0)),
                threat_explanation=b_data.get("threatExplanation", ""),
                rms=float(features.get("rms", 0.0)),
                kurtosis=float(features.get("kurtosis", 0.0)),
                crest_factor=float(features.get("crestFactor", 0.0)),
                variance=float(features.get("variance", 0.0)),
                high_freq_ratio=float(features.get("highFreqRatio", 0.0)),
                spectral_centroid_hz=float(features.get("spectralCentroidHz", 0.0)),
                shap_values_json=json.dumps(shap_dict) if shap_dict else None,
            )
            db.add(bearing_feat)

        db.commit()
        db.refresh(analysis_rec)
        return analysis_rec
    except Exception as e:
        db.rollback()
        print(f"[WARNING] Error saving analysis record to DB: {e}")
        return None


def get_analysis_history(db: Session, limit: int = 50) -> List[Dict[str, Any]]:
    """
    Fetches the latest analysis runs from the database formatted matching the frontend schema.
    """
    if db is None:
        return []

    try:
        records = (
            db.query(AnalysisRecordModel)
            .order_by(AnalysisRecordModel.created_at.desc())
            .limit(limit)
            .all()
        )

        history_list = []
        for rec in records:
            bearings_map = {}
            for bf in rec.bearings:
                shap_parsed = {}
                if bf.shap_values_json:
                    try:
                        shap_parsed = json.loads(bf.shap_values_json)
                    except Exception:
                        shap_parsed = {}

                bearings_map[bf.position] = {
                    "status": bf.status,
                    "confidence": bf.confidence,
                    "faultType": bf.fault_type,
                    "anomalyScore": bf.anomaly_score,
                    "anomalyPercentage": bf.anomaly_percentage,
                    "threatExplanation": bf.threat_explanation or "",
                    "features": {
                        "rms": bf.rms,
                        "kurtosis": bf.kurtosis,
                        "crestFactor": bf.crest_factor,
                        "highFreqRatio": bf.high_freq_ratio,
                        "variance": bf.variance,
                        "spectralCentroidHz": bf.spectral_centroid_hz,
                    },
                    "shapValues": shap_parsed
                }

            history_list.append({
                "analysis_id": rec.analysis_id,
                "dataset_id": rec.dataset_id,
                "filename": rec.filename,
                "timestamp": rec.created_at.strftime("%Y-%m-%d %H:%M:%S") if rec.created_at else "",
                "bearings": bearings_map,
                "pdfReport": rec.pdf_report_path
            })

        return history_list
    except Exception as e:
        print(f"[WARNING] Error fetching analysis history from DB: {e}")
        return []


def get_analysis_by_id(db: Session, analysis_id: str) -> Optional[Dict[str, Any]]:
    if db is None:
        return None

    try:
        rec = db.query(AnalysisRecordModel).filter(AnalysisRecordModel.analysis_id == analysis_id).first()
        if not rec:
            return None

        bearings_map = {}
        for bf in rec.bearings:
            shap_parsed = {}
            if bf.shap_values_json:
                try:
                    shap_parsed = json.loads(bf.shap_values_json)
                except Exception:
                    shap_parsed = {}

            bearings_map[bf.position] = {
                "status": bf.status,
                "confidence": bf.confidence,
                "faultType": bf.fault_type,
                "anomalyScore": bf.anomaly_score,
                "anomalyPercentage": bf.anomaly_percentage,
                "threatExplanation": bf.threat_explanation or "",
                "features": {
                    "rms": bf.rms,
                    "kurtosis": bf.kurtosis,
                    "crestFactor": bf.crest_factor,
                    "highFreqRatio": bf.high_freq_ratio,
                    "variance": bf.variance,
                    "spectralCentroidHz": bf.spectral_centroid_hz,
                },
                "shapValues": shap_parsed
            }

        return {
            "analysis_id": rec.analysis_id,
            "dataset_id": rec.dataset_id,
            "filename": rec.filename,
            "timestamp": rec.created_at.strftime("%Y-%m-%d %H:%M:%S") if rec.created_at else "",
            "bearings": bearings_map,
            "pdfReport": rec.pdf_report_path
        }
    except Exception as e:
        print(f"[WARNING] Error fetching analysis by ID from DB: {e}")
        return None


# --------------------------------------------------
# Report Operations
# --------------------------------------------------

def save_report_record(
    db: Session,
    analysis_id: str,
    report_name: str,
    file_path: str,
) -> Optional[ReportRecordModel]:
    if db is None:
        return None
    try:
        report_rec = ReportRecordModel(
            analysis_id=analysis_id,
            report_name=report_name,
            file_path=file_path,
            generated_at=datetime.utcnow()
        )
        db.add(report_rec)
        db.commit()
        db.refresh(report_rec)
        return report_rec
    except Exception as e:
        db.rollback()
        print(f"[WARNING] Error saving report record to DB: {e}")
        return None
