from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("api", "0027_procedure_doctor_share")]
    operations = [
        migrations.AddField(
            model_name="freecamp", name="doctor_schedule",
            field=models.JSONField(default=list, blank=True),
        ),
    ]
