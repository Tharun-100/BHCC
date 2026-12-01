from .models import Appointment


def statement_appointments(start, end):
    return Appointment.objects.filter(
        status=Appointment.Status.COMPLETED,
        date__range=(start, end),
    ).order_by("-created_at")
