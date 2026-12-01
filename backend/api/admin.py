import calendar
import csv
from decimal import Decimal

from django import forms
from django.contrib import admin
from django.core.exceptions import PermissionDenied
from django.db.models import Count, Sum
from django.http import HttpResponse
from django.template.response import TemplateResponse
from django.urls import path
from django.utils import timezone

from .models import AdminAuditLog, Appointment, AttendanceRecord, CampRegistration, Consultation, ConsentRecord, DataDeletionRequest, Department, DoctorAvailability, EmailDeliveryLog, Feedback, FreeCamp, LabRegistration, LeaveRequest, PayrollRecord, Prescription, UserProfile
from .revenue import statement_appointments


class RevenuePeriodForm(forms.Form):
    start = forms.DateField(label="Start date", widget=forms.DateInput(attrs={"type": "date"}))
    end = forms.DateField(label="End date", widget=forms.DateInput(attrs={"type": "date"}))

    def clean(self):
        dates = super().clean()
        if "start" in dates and "end" in dates and dates["end"] < dates["start"]:
            self.add_error("end", "The end date must be on or after the start date.")
        return dates


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    change_list_template = "admin/api/appointment/change_list.html"

    def get_urls(self):
        return [
            path(
                "revenue-statement/",
                self.admin_site.admin_view(self.revenue_statement),
                name="api_appointment_revenue_statement",
            ),
        ] + super().get_urls()

    def revenue_statement(self, request):
        if not self.has_view_permission(request):
            raise PermissionDenied

        today = timezone.localdate()
        default_period = {
            "start": today.replace(day=1).isoformat(),
            "end": today.replace(day=calendar.monthrange(today.year, today.month)[1]).isoformat(),
        }
        form = RevenuePeriodForm(request.GET if request.GET else default_period)
        context = {
            **self.admin_site.each_context(request),
            "opts": self.model._meta,
            "title": "Revenue statement",
            "form": form,
        }
        if form.is_valid():
            start, end = form.cleaned_data["start"], form.cleaned_data["end"]
            appointments = statement_appointments(start, end)
            if request.GET.get("download") == "csv":
                response = HttpResponse(content_type="text/csv; charset=utf-8")
                response["Content-Disposition"] = f'attachment; filename="bhcc-revenue-{start}_to_{end}.csv"'
                response.write("\ufeff")
                writer = csv.writer(response)
                writer.writerow(["Type", "Date", "Reference", "Description", "Gross Amount", "Clinic Revenue"])
                for pk, date, patient, doctor, fee in appointments.values_list(
                    "pk", "date", "patient_name", "doctor_name", "fee"
                ).iterator():
                    description = f"{patient} - {doctor}"
                    if description.lstrip().startswith(("=", "+", "-", "@")) or description.startswith(("\t", "\r", "\n")):
                        description = "'" + description
                    writer.writerow(["Doctor consultation", date, pk, description, fee, Decimal(fee) / 2])
                return response

            totals = appointments.aggregate(transactions=Count("pk"), gross=Sum("fee"))
            revenue = Decimal(totals["gross"] or 0) / 2
            context.update(
                transactions=totals["transactions"],
                revenue=revenue,
                average_ticket=revenue / totals["transactions"] if totals["transactions"] else 0,
                download_query=f"start={start}&end={end}&download=csv",
            )
        return TemplateResponse(request, "admin/api/appointment/revenue_statement.html", context)

admin.site.register(UserProfile)
admin.site.register(Department)
admin.site.register(Feedback)
admin.site.register(LabRegistration)
admin.site.register(FreeCamp)
admin.site.register(CampRegistration)
admin.site.register(PayrollRecord)
admin.site.register(DoctorAvailability)
admin.site.register(AttendanceRecord)
admin.site.register(LeaveRequest)
admin.site.register(Consultation)
admin.site.register(Prescription)
admin.site.register(ConsentRecord)
admin.site.register(DataDeletionRequest)
admin.site.register(AdminAuditLog)
admin.site.register(EmailDeliveryLog)
