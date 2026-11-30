from datetime import datetime, timezone

import pytest

from zoj_sso.auth_mail import new_login_email, verification_email
from zoj_sso.mail import MailJob
from zoj_sso.mail_worker import _wordmark


@pytest.mark.parametrize(("purpose", "label"), [
    ("login", "로그인"), ("password", "비밀번호 변경"),
    ("new_environment", "새 환경 로그인"), ("security", "새 환경 로그인"),
])
def test_verification_preserves_design_and_formats_actual_lifetime(purpose, label):
    code = "381057"
    content = verification_email(code=code, ttl_seconds=90, purpose=purpose)
    assert content.subject == f"[ZOJ] {label} 인증번호 안내"
    hidden_preview = content.body_html.partition('aria-hidden="true"')[2].partition("</div>")[0]
    assert hidden_preview and code not in hidden_preview
    assert code not in content.subject and code not in content.body_text.splitlines()[0]
    assert f">{code}</p>" in content.body_html and 'class="verification-code"' in content.body_html
    for body in (content.body_text, content.body_html):
        assert "1분 30초 동안 유효합니다" in body
        assert "인증번호는 다른 사람에게 알려주지 마세요" in body


def test_new_environment_notice_contains_kst_time_and_safe_environment_markup():
    stamp = int(datetime(2026, 12, 1, 23, 58, tzinfo=timezone.utc).timestamp())
    url = "https://sso.zoj.kr/account"
    content = new_login_email(occurred_at=stamp, environment="Chrome <&> Windows", account_url=url)
    assert "새로운 환경에서 로그인했습니다" in content.subject
    for body in (content.body_text, content.body_html):
        assert "2026년 12월 2일 08:58 KST" in body
        assert url in body
    assert "Chrome <&> Windows" in content.body_text
    assert "Chrome &lt;&amp;&gt; Windows" in content.body_html
    assert "Chrome <&> Windows" not in content.body_html
    assert "verification-code\" dir=" not in content.body_html


def test_branded_templates_use_the_wordmark_that_core_delivery_attaches():
    for body in (
        verification_email(code="381057", ttl_seconds=30).body_html,
        new_login_email(occurred_at=0, environment="Linux", account_url="https://sso.zoj.kr/account").body_html,
    ):
        job = MailJob("sso", "test", "member@example.org", "알림", "본문", body, 1, 200, "lease")
        assert _wordmark(job).startswith(b"\x89PNG\r\n\x1a\n")
