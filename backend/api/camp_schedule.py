import re

from rest_framework.exceptions import ValidationError

from .models import UserProfile, UserRole


def minutes(value):
    if not isinstance(value, str) or not re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]", value):
        raise ValidationError({"detail": "Enter valid start and end times."})
    return int(value[:2]) * 60 + int(value[3:])


def slots(schedule, doctor_id):
    for row in schedule:
        if row["doctorId"] == str(doctor_id):
            step = row["interval"]
            for t in range(minutes(row["start"]), minutes(row["end"]) - step + 1, step):
                yield f"{t // 60:02d}:{t % 60:02d}"


def validate_schedule(rows, departments):
    if not isinstance(rows, list):
        raise ValidationError({"detail": "Expected a list of doctor sessions."})
    names = {d.name.casefold() for d in departments}
    doctors = {str(p.user_id): p for p in UserProfile.objects.filter(
        role=UserRole.DOCTOR, user__is_active=True
    )} if rows else {}
    schedule = []
    for index, row in enumerate(rows, start=1):
        if not isinstance(row, dict):
            raise ValidationError({"detail": "Invalid doctor session."})
        key = str(row.get("doctorId"))
        doctor = doctors.get(key)
        if not doctor:
            raise ValidationError({"detail": f"Session {index} needs an active doctor. Choose another doctor or activate the account."})
        if (doctor.department or "").casefold() not in names:
            raise ValidationError({"detail": f"Check the department for {doctor.name} in session {index}. Select the matching camp department."})
        start, end, step = row.get("start"), row.get("end"), row.get("interval")
        a, b = minutes(start), minutes(end)
        if type(step) is not int or not 6 <= step <= 1440 or b - a < step:
            raise ValidationError({"detail": "Allow at least one full appointment of 6 minutes or more."})
        if any(r["doctorId"] == key and start < r["end"] and end > r["start"] for r in schedule):
            raise ValidationError({"detail": "Sessions for the same doctor cannot overlap."})
        schedule.append(dict(doctorId=key, start=start, end=end, interval=step))
    return sorted(schedule, key=lambda r: r["start"])
