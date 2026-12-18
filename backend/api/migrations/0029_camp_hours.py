from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("api", "0028_camp_schedule")]
    operations = [
        migrations.AddField(
            model_name="freecamp", name=name, field=models.TimeField(null=True, blank=True)
        )
        for name in ("start_time", "end_time")
    ]
