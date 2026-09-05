from datetime import datetime
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Text,
    DateTime,
    Boolean,
    ForeignKey,
)
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email = Column(String(120), unique=True, index=True, nullable=False)
    full_name = Column(String(100), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default="engineer")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)


class Asset(Base):
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    asset_type = Column(String(50), default="CWRU Bearing Rig")
    location = Column(String(100), default="Main Laboratory")
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    datasets = relationship("DatasetRecord", back_populates="asset", cascade="all, delete-orphan")


class DatasetRecord(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    dataset_id = Column(String(64), unique=True, index=True, nullable=False)
    asset_id = Column(Integer, ForeignKey("assets.id", ondelete="SET NULL"), nullable=True)
    filename = Column(String(255), nullable=False)
    sampling_rate = Column(Float, default=12000.0)
    motor_load_hp = Column(Float, nullable=True)
    drive_samples = Column(Integer, nullable=True)
    fan_samples = Column(Integer, nullable=True)
    drive_dominant_freq = Column(Float, nullable=True)
    fan_dominant_freq = Column(Float, nullable=True)
    drive_dominant_amp = Column(Float, nullable=True)
    fan_dominant_amp = Column(Float, nullable=True)
    storage_path = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    asset = relationship("Asset", back_populates="datasets")
    analyses = relationship("AnalysisRecordModel", back_populates="dataset", cascade="all, delete-orphan")


class AnalysisRecordModel(Base):
    __tablename__ = "analysis_records"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    analysis_id = Column(String(64), unique=True, index=True, nullable=False)
    dataset_id = Column(String(64), ForeignKey("datasets.dataset_id", ondelete="SET NULL"), nullable=True, index=True)
    filename = Column(String(255), nullable=False)
    overall_status = Column(String(50), default="Healthy")
    pdf_report_path = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset = relationship("DatasetRecord", back_populates="analyses")
    bearings = relationship("BearingFeatureModel", back_populates="analysis", cascade="all, delete-orphan")
    reports = relationship("ReportRecordModel", back_populates="analysis", cascade="all, delete-orphan")


class BearingFeatureModel(Base):
    __tablename__ = "bearing_features"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    analysis_id = Column(String(64), ForeignKey("analysis_records.analysis_id", ondelete="CASCADE"), index=True, nullable=False)
    position = Column(String(50), nullable=False)  # "driveEnd" or "fanEnd"
    status = Column(String(50), nullable=False)    # "Healthy", "Warning", "Fault"
    confidence = Column(Float, default=0.0)
    fault_type = Column(String(100), default="Normal")
    anomaly_score = Column(Float, default=0.0)
    anomaly_percentage = Column(Float, default=0.0)
    threat_explanation = Column(Text, nullable=True)

    # Time & Frequency Domain Features
    rms = Column(Float, default=0.0)
    kurtosis = Column(Float, default=0.0)
    crest_factor = Column(Float, default=0.0)
    variance = Column(Float, default=0.0)
    high_freq_ratio = Column(Float, default=0.0)
    spectral_centroid_hz = Column(Float, default=0.0)

    # Prognostics & Remaining Useful Life (RUL)
    health_index = Column(Float, default=100.0)
    estimated_rul_hours = Column(Float, default=8760.0)
    rul_confidence_lower = Column(Float, default=7000.0)
    rul_confidence_upper = Column(Float, default=10000.0)
    degradation_stage = Column(String(50), default="Normal Operation")
    iso_severity_zone = Column(String(20), default="Zone A (Good)")
    trajectory_json = Column(Text, nullable=True)

    # SHAP Explainability stored as JSON text
    shap_values_json = Column(Text, nullable=True)

    analysis = relationship("AnalysisRecordModel", back_populates="bearings")


class ReportRecordModel(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    analysis_id = Column(String(64), ForeignKey("analysis_records.analysis_id", ondelete="CASCADE"), index=True, nullable=False)
    report_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    generated_at = Column(DateTime, default=datetime.utcnow)

    analysis = relationship("AnalysisRecordModel", back_populates="reports")


class WorkOrderModel(Base):
    __tablename__ = "work_orders"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    work_order_id = Column(String(64), unique=True, index=True, nullable=False)
    analysis_id = Column(String(64), nullable=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(String(50), default="MEDIUM")  # "CRITICAL", "HIGH", "MEDIUM", "ROUTINE"
    status = Column(String(50), default="OPEN")        # "OPEN", "IN_PROGRESS", "COMPLETED", "CANCELLED"
    assigned_technician = Column(String(100), default="Plant Maintenance Team")
    recommended_parts = Column(Text, nullable=True)
    target_component = Column(String(100), default="Rotary Motor Bearings")
    due_date = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

