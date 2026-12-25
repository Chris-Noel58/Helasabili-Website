from django.conf import settings
from django.utils import timezone

from core.analytics import pop_events_js
from core.models import ContactInfo, AboutPage, Course
from .models import SiteSettings, TeamMember


def site_context(request):
    """
    Global context processor to make site-wide data available to all templates
    """
    try:
        contact_info = ContactInfo.objects.first()
    except:
        contact_info = None
    
    try:
        about_page = AboutPage.objects.first()
    except:
        about_page = None
    
    try:
        site_settings = SiteSettings.objects.first()
    except Exception:
        site_settings = None

    holiday = None
    if site_settings and site_settings.holiday_is_active():
        today = timezone.localdate()
        # Count down to the coming 1 January; in January it has passed and shows a greeting.
        new_year = today.year + 1 if today.month == 12 else today.year
        holiday = {
            'message': site_settings.holiday_message,
            'snow': site_settings.holiday_snow,
            'countdown': site_settings.holiday_countdown,
            'new_year': new_year,
            # Midnight in Nairobi, whatever the visitor's own time zone
            'new_year_at': f'{new_year}-01-01T00:00:00+03:00',
        }

    # Add active team members to all templates
    try:
        team_members = TeamMember.objects.filter(is_active=True).order_by('order')
    except Exception:
        team_members = []

    return {
        'ga_measurement_id': settings.GA_MEASUREMENT_ID,
        'analytics_events': pop_events_js(request),
        'contact_info': contact_info,
        'about_page': about_page,
        'site_name': 'Helasabili Mobile Capital Ltd',
        'site_tagline': 'Verified land plots & affordable housing — Nakuru & Nanyuki',
        'site_settings': site_settings,
        'holiday': holiday,
        'team_members': team_members,
        'site_visit_projects': Course.objects.filter(
            is_active=True,
        ).order_by('-created_at', '-pk')[:6],
    }
