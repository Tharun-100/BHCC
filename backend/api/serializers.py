from __future__ import annotations

from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Appointment, Department, DoctorAvailability, Feedback, LabRegistration, PayrollRecord, UserProfile, UserRole


class UserOutSerializer(serializers.Serializer):
    id = serializers.CharField()
    name = serializers.CharField()
    email = serializers.EmailField()
    role = serializers.ChoiceField(choices=UserRole.choices)
    avatar = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    specialty = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    department = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    experience = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    fee = serializers.IntegerField(required=False, allow_null=True)
    salary = serializers.IntegerField(required=False, allow_null=True)
    staffType = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    availableDays = serializers.ListField(child=serializers.CharField(), required=False)
    workingHours = serializers.DictField(child=serializers.CharField(), required=False)
    weeklySchedule = serializers.DictField(required=False)
    patientProfile = serializers.DictField(required=False)
    patientId = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    medicalRegistrationNumber = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    registrationCouncil = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    qualification = serializers.CharField(required=False, allow_blank=True, allow_null=True)


def user_to_out(user: User) -> dict:
    profile = getattr(user, "profile", None)
    role = profile.role if profile else UserRole.PATIENT
    name = (profile.name if profile and profile.name else (user.get_full_name() or user.first_name or "")).strip() or user.username
    weekly_schedule = getattr(profile, "weekly_schedule", {}) if profile else {}
    if profile and not weekly_schedule:
        weekly_schedule = {
            day: [{"start": profile.working_hours_start, "end": profile.working_hours_end}]
            for day in profile.available_days
        }
    available_days = [day for day, windows in weekly_schedule.items() if windows] if weekly_schedule else (getattr(profile, "available_days", []) if profile else [])
    data = {
        "id": str(user.id),
        "name": name,
        "avatar": getattr(profile, "avatar_data_url", "") or None,
        "email": user.email or user.username,
        "role": role,
        "specialty": getattr(profile, "specialty", "") or None,
        "department": getattr(profile, "department", "") or None,
        "experience": getattr(profile, "experience", "") or None,
        "fee": getattr(profile, "fee", None),
        "salary": getattr(profile, "salary", None),
        "staffType": getattr(profile, "staff_type", "") or None,
        "availableDays": available_days,
        "workingHours": {
            "start": getattr(profile, "working_hours_start", "09:00") if profile else "09:00",
            "end": getattr(profile, "working_hours_end", "17:00") if profile else "17:00",
        },
        "weeklySchedule": weekly_schedule,
        "patientId": getattr(profile, "patient_id", None),
        "medicalRegistrationNumber": getattr(profile, "medical_registration_number", "") or None,
        "registrationCouncil": getattr(profile, "registration_council", "") or None,
        "qualification": getattr(profile, "qualification", "") or None,
    }
    if profile:
        data["patientProfile"] = {
            "address": profile.address,
            "nativePlace": profile.native_place,
            "phoneNo": profile.phone_no,
            "age": profile.age,
            "gender": profile.gender,
            "profession": profile.profession,
            "isMarried": profile.is_married,
            "hasChildren": profile.has_children,
            "annualIncomeRange": profile.annual_income_range,
            "religion": profile.religion,
            "iskconVisited": profile.iskcon_visited,
            "iskconVisitFrequency": profile.iskcon_visit_frequency,
            "chantsHareKrishna": profile.chants_hare_krishna,
            "mahamantraRounds": profile.mahamantra_rounds,
            "prabhupadaBooks": {
                "small": profile.prabhupada_small_books_status,
                "medium": profile.prabhupada_medium_books_status,
                "big": profile.prabhupada_big_books_status,
            },
        }
    return data


def public_doctor_to_out(user: User) -> dict:
    """Public doctor directory fields; never expose contact, salary or patient data."""
    profile = user.profile
    schedule = profile.weekly_schedule or {
        day: [{"start": profile.working_hours_start, "end": profile.working_hours_end}]
        for day in profile.available_days
    }
    return {
        "id": str(user.id),
        "name": profile.name or user.get_full_name() or "Doctor",
        "avatar": profile.avatar_data_url or None,
        "role": UserRole.DOCTOR,
        "specialty": profile.specialty or None,
        "department": profile.department or None,
        "experience": profile.experience or None,
        "fee": profile.fee,
        "availableDays": [day for day, windows in schedule.items() if windows],
        "workingHours": {"start": profile.working_hours_start, "end": profile.working_hours_end},
        "weeklySchedule": schedule,
        "medicalRegistrationNumber": profile.medical_registration_number or None,
        "registrationCouncil": profile.registration_council or None,
        "qualification": profile.qualification or None,
    }


class DepartmentSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source="pk", read_only=True)
    icon = serializers.CharField(required=False, allow_blank=True, default="")
    description = serializers.CharField(required=False, allow_blank=True, default="")
    baseFee = serializers.IntegerField(source="base_fee", required=False, min_value=0, default=0)
    tokenPrefix = serializers.CharField(source="token_prefix", required=False, allow_blank=True, default="")

    class Meta:
        model = Department
        fields = ["id", "name", "icon", "description", "baseFee", "location", "tokenPrefix"]


class AppointmentSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source="pk", read_only=True)
    patientId = serializers.CharField(source="patient_id", read_only=True)
    doctorId = serializers.CharField(source="doctor_id")
    patientName = serializers.CharField(source="patient_name")
    patientMobile = serializers.SerializerMethodField()
    patientAge = serializers.SerializerMethodField()
    patientGender = serializers.SerializerMethodField()
    doctorName = serializers.CharField(source="doctor_name")

    class Meta:
        model = Appointment
        fields = [
            "id",
            "patientId",
            "patientName",
            "patientMobile",
            "patientAge",
            "patientGender",
            "doctorId",
            "doctorName",
            "department",
            "date",
            "time",
            "fee",
            "procedureCharges",
            "procedureTotal",
            "collectedAmount",
            "balanceDue",
            "overpaidAmount",
            "baseConsultationFee",
            "concessionPercent",
            "concessionAmount",
            "concessionReason",
            "doctorSharePercent",
            "doctorShareAmount",
            "recordedAfterService",
            "historicalEntryReason",
            "tokenNumber",
            "followUpOf",
            "isFreeFollowUp",
            "rescheduledFrom",
            "rescheduleReason",
            "rescheduledAt",
            "status",
            "paymentId",
            "paymentStatus",
            "paymentMethod",
            "paymentReference",
            "paymentRecordedAt",
            "cancellationReason",
            "cancelledAt",
            "refundStatus",
            "refundMethod",
            "refundAmount",
            "refundReference",
            "refundNotes",
        ]

    paymentId = serializers.CharField(source="payment_id", allow_blank=True, required=False)
    collectedAmount = serializers.IntegerField(source="collected_amount", read_only=True)
    procedureCharges = serializers.SerializerMethodField()
    procedureTotal = serializers.SerializerMethodField()
    balanceDue = serializers.SerializerMethodField()
    overpaidAmount = serializers.SerializerMethodField()

    def get_procedureCharges(self, obj):
        return [{"procedureId": str(row.procedure_id), "name": row.name, "charge": row.charge} for row in obj.procedure_charges.all()]

    def get_procedureTotal(self, obj):
        return sum(row.charge for row in obj.procedure_charges.all())

    def get_balanceDue(self, obj):
        return max(0, obj.fee - obj.collected_amount)

    def get_overpaidAmount(self, obj):
        return max(0, obj.collected_amount - obj.fee)
    baseConsultationFee = serializers.IntegerField(source="base_consultation_fee", read_only=True)
    concessionPercent = serializers.IntegerField(source="concession_percent", required=False, min_value=0, max_value=100)
    concessionAmount = serializers.IntegerField(source="concession_amount", read_only=True)
    concessionReason = serializers.CharField(source="concession_reason", required=False, allow_blank=True)
    doctorSharePercent = serializers.IntegerField(source="doctor_share_percent", read_only=True)
    doctorShareAmount = serializers.IntegerField(source="doctor_share_amount", read_only=True)
    recordedAfterService = serializers.BooleanField(source="recorded_after_service", read_only=True)
    historicalEntryReason = serializers.CharField(source="historical_entry_reason", read_only=True)
    tokenNumber = serializers.CharField(source="token_number", read_only=True)
    followUpOf = serializers.CharField(source="follow_up_of_id", required=False, allow_null=True)
    isFreeFollowUp = serializers.SerializerMethodField()
    rescheduledFrom = serializers.CharField(source="rescheduled_from_id", read_only=True, allow_null=True)
    rescheduleReason = serializers.CharField(source="reschedule_reason", read_only=True)
    rescheduledAt = serializers.DateTimeField(source="rescheduled_at", read_only=True, allow_null=True)
    paymentStatus = serializers.CharField(source="payment_status", allow_blank=True, required=False)
    paymentMethod = serializers.CharField(source="payment_method", read_only=True)
    paymentReference = serializers.CharField(source="payment_reference", read_only=True)
    paymentRecordedAt = serializers.DateTimeField(source="payment_recorded_at", read_only=True, allow_null=True)
    cancellationReason = serializers.CharField(source="cancellation_reason", read_only=True)
    cancelledAt = serializers.DateTimeField(source="cancelled_at", read_only=True, allow_null=True)
    refundStatus = serializers.CharField(source="refund_status", read_only=True)
    refundMethod = serializers.CharField(source="refund_method", read_only=True)
    refundAmount = serializers.IntegerField(source="refund_amount", read_only=True)
    refundReference = serializers.CharField(source="refund_reference", read_only=True)
    refundNotes = serializers.CharField(source="refund_notes", read_only=True)

    def get_isFreeFollowUp(self, obj: Appointment) -> bool:
        return bool(obj.follow_up_of_id and obj.payment_method == "FREE_FOLLOW_UP")

    def get_patientMobile(self, obj: Appointment) -> str:
        profile = getattr(obj.patient, "profile", None)
        return getattr(profile, "phone_no", "") or ""

    def get_patientAge(self, obj: Appointment):
        profile = getattr(obj.patient, "profile", None)
        return getattr(profile, "age", None)

    def get_patientGender(self, obj: Appointment) -> str:
        profile = getattr(obj.patient, "profile", None)
        return getattr(profile, "gender", "") or ""


class FeedbackOutSerializer(serializers.Serializer):
    id = serializers.CharField()
    patientName = serializers.CharField()
    rating = serializers.IntegerField()
    comment = serializers.CharField()
    date = serializers.CharField()


class LabRegistrationSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source="pk", read_only=True)
    time = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    phoneNo = serializers.CharField(source="phone_no", required=False)
    nativePlace = serializers.CharField(source="native_place", required=False)
    patientId = serializers.CharField(source="patient.profile.patient_id", read_only=True, allow_null=True)
    patientUserId = serializers.CharField(source="patient_id", read_only=True, allow_null=True)
    departmentId = serializers.CharField(source="department_id", read_only=True, allow_null=True)
    departmentName = serializers.CharField(source="department.name", read_only=True, allow_null=True)
    tokenNumber = serializers.CharField(source="token_number", read_only=True)
    isFreeCamp = serializers.BooleanField(source="is_free_camp", read_only=True)
    campAppointment = serializers.SerializerMethodField()

    def get_campAppointment(self, obj):
        appointment = getattr(getattr(obj, "camp_registration", None), "appointment", None)
        if appointment:
            return {"doctor": appointment.doctor_name, "date": appointment.date,
                    "time": appointment.time, "token": appointment.token_number,
                    "status": appointment.status}

    campId = serializers.CharField(source="camp_registration.camp_id", read_only=True, allow_null=True)
    campDate = serializers.DateField(source="camp_registration.camp.date", read_only=True, allow_null=True)
    campStart = serializers.TimeField(source="camp_registration.camp.start_time", format="%H:%M", read_only=True, allow_null=True)
    campEnd = serializers.TimeField(source="camp_registration.camp.end_time", format="%H:%M", read_only=True, allow_null=True)
    campName = serializers.CharField(source="camp_registration.camp.name", read_only=True, allow_null=True)

    class Meta:
        model = LabRegistration
        fields = ["id", "name", "age", "gender", "phoneNo", "address", "nativePlace", "patientId", "patientUserId", "departmentId", "departmentName", "tokenNumber", "isFreeCamp", "campId", "campName", "campDate", "campStart", "campEnd", "campAppointment", "fee", "time", "createdAt"]

    def get_time(self, obj: LabRegistration) -> str:
        return obj.created_at.astimezone().strftime("%I:%M %p")


class CampHoursSerializer(serializers.Serializer):
    startTime = serializers.TimeField(source="start_time", allow_null=True, default=None)
    endTime = serializers.TimeField(source="end_time", allow_null=True, default=None)

    def validate(self, attrs):
        start, end = attrs["start_time"], attrs["end_time"]
        if (start is None) != (end is None) or (start and end <= start):
            raise serializers.ValidationError({"detail": "Enter both camp times with the end after the start, or leave both blank."})
        return attrs


class AvailabilitySerializer(serializers.Serializer):
    doctorId = serializers.CharField()
    date = serializers.DateField()
    slots = serializers.ListField(child=serializers.CharField())


class PayrollRecordSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source="pk", read_only=True)
    employeeId = serializers.CharField(source="employee_id", read_only=True)
    employeeName = serializers.CharField(source="employee.profile.name", read_only=True)
    employeeRole = serializers.CharField(source="employee.profile.role", read_only=True)
    paymentDate = serializers.DateField(source="payment_date", allow_null=True, required=False)
    paymentMethod = serializers.CharField(source="payment_method", allow_blank=True, required=False)
    confirmedBy = serializers.CharField(source="confirmed_by.profile.name", read_only=True, allow_null=True)
    confirmedAt = serializers.DateTimeField(source="confirmed_at", read_only=True, allow_null=True)

    class Meta:
        model = PayrollRecord
        fields = ["id", "employeeId", "employeeName", "employeeRole", "month", "amount", "status", "paymentDate", "paymentMethod", "reference", "remarks", "confirmedBy", "confirmedAt"]
