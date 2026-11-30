"""Branded mail for ZOJ's shared authentication flows."""

from dataclasses import dataclass
from datetime import datetime
from html import escape
from zoneinfo import ZoneInfo


KST = ZoneInfo("Asia/Seoul")
VERIFICATION_CONTEXT = {
    "login": "로그인",
    "password": "비밀번호 변경",
    "new_environment": "새 환경 로그인",
    "security": "새 환경 로그인",
}
VERIFICATION_SAFETY = (
    "직접 요청하지 않은 메일이라면 무시하셔도 됩니다.",
    "인증번호는 다른 사람에게 알려주지 마세요.",
)


@dataclass(frozen=True)
class MailContent:
    subject: str
    body_text: str
    body_html: str


def _branded_email(
    *, title: str, eyebrow: str, preheader: str, body: str, details_html: str, footer: tuple[str, ...],
) -> str:
    footer_html = "<br>".join(escape(line) for line in footer)
    preview_spacer = "&#8204;&nbsp;" * 64
    return f"""<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>{escape(title)}</title>
    <style>
      body, table, td, a {{ -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }}
      table, td {{ mso-table-lspace:0pt; mso-table-rspace:0pt; }}
      a[x-apple-data-detectors] {{ color:inherit!important; text-decoration:none!important; }}
      @media screen and (min-width:481px) {{
        .verification-code {{ font-size:44px!important; letter-spacing:8px!important; text-indent:8px!important; }}
      }}
      @media screen and (max-width:480px) {{
        .mail-outer {{ padding:20px 12px!important; }}
        .mail-brand {{ padding:0 4px 18px!important; }}
        .mail-hero {{ padding:28px 22px!important; }}
        .mail-title {{ font-size:25px!important; }}
        .mail-content {{ padding:26px 22px!important; }}
        .verification-code {{ font-size:34px!important; letter-spacing:6px!important; text-indent:6px!important; }}
      }}
    </style>
  </head>
  <body style="margin:0;padding:0;background:#f1f2f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Apple SD Gothic Neo','Malgun Gothic',Arial,sans-serif">
    <div aria-hidden="true" style="display:none!important;visibility:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;max-height:0;max-width:0;overflow:hidden;mso-hide:all">{escape(preheader)}{preview_spacer}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f1f2f7" style="border-collapse:collapse;table-layout:fixed">
      <tr>
        <td class="mail-outer" align="center" style="padding:36px 16px">
          <!--[if mso]><table role="presentation" width="600" cellspacing="0" cellpadding="0"><tr><td><![endif]-->
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;border-spacing:0;table-layout:fixed">
            <tr>
              <td class="mail-brand" style="padding:0 4px 22px">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td width="52" valign="middle"><a href="https://zoj.kr/" style="text-decoration:none"><img src="cid:zoj-wordmark" alt="ZOJ" width="38" height="42" style="display:block;border:0;width:38px;height:42px;color:#6d54d8;font-size:14px;font-weight:700"></a></td>
                    <td valign="middle" style="color:#394157;font-size:12px;font-weight:600;line-height:1.6">Zerone Online Judge</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td class="mail-hero" bgcolor="#1c2238" style="padding:32px 36px;border-top:4px solid #b9a5f5;border-radius:18px 18px 0 0">
                <p style="margin:0 0 13px;color:#c5e8ab;font-size:12px;line-height:1.5;font-weight:700;letter-spacing:.5px">{escape(eyebrow)}</p>
                <h1 class="mail-title" style="margin:0;color:#ffffff;font-size:29px;line-height:1.45;letter-spacing:-.8px;font-weight:700;word-break:keep-all;overflow-wrap:anywhere">{escape(title)}</h1>
              </td>
            </tr>
            <tr>
              <td class="mail-content" bgcolor="#ffffff" style="padding:30px 36px 34px;border:1px solid #e5e7ef;border-top:0;border-radius:0 0 18px 18px">
                <p style="margin:0;color:#525b70;font-size:15px;line-height:1.85;word-break:keep-all;overflow-wrap:anywhere">{escape(body)}</p>
                {details_html}
                <p style="margin:22px 0 0;color:#687286;font-size:13px;line-height:1.8;word-break:keep-all">{footer_html}</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:24px 12px 0;color:#687286;font-size:11px;line-height:1.9">
                ZOJ 계정에서 보내는 자동 알림입니다.<br>
                <a href="https://zoj.kr/" style="display:inline-block;margin-top:10px;color:#6c6584;font-size:11px;text-decoration:none">Zerone Online Judge &#8599;</a>
              </td>
            </tr>
          </table>
          <!--[if mso]></td></tr></table><![endif]-->
        </td>
      </tr>
    </table>
  </body>
</html>"""


def verification_email(*, code: str, ttl_seconds: int, purpose: str = "login") -> MailContent:
    context = VERIFICATION_CONTEXT[purpose]
    minutes, seconds = divmod(ttl_seconds, 60)
    duration = " ".join(
        part for part in (f"{minutes}분" if minutes else "", f"{seconds}초" if seconds else "") if part
    ) or "0초"
    hint = f"요청 시점부터 {duration} 동안 유효합니다."
    instruction = "아래 인증번호를 요청한 화면에 입력해 주세요."
    details = f"""
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:24px;border:1px solid #e5def8;border-radius:16px;table-layout:fixed">
        <tr><td align="center" bgcolor="#f6f3ff" style="padding:26px 12px;border-radius:16px">
          <p style="margin:0 0 12px;color:#78649e;font-size:12px;font-weight:700;line-height:1.5">{context} 인증번호</p>
          <p class="verification-code" dir="ltr" style="margin:0;color:#35285e;font-family:'Courier New',monospace;font-size:36px;font-weight:700;line-height:1.3;letter-spacing:6px;text-indent:6px;white-space:nowrap">{escape(code)}</p>
          <p style="margin:16px 0 0;color:#746788;font-size:12px;line-height:1.7">{hint}</p>
        </td></tr>
      </table>
    """
    return MailContent(
        subject=f"[ZOJ] {context} 인증번호 안내",
        body_text="\n".join((instruction, "", f"{context} 인증번호는 {code}입니다.", hint, "", *VERIFICATION_SAFETY)),
        body_html=_branded_email(
            title="인증을 마무리해 주세요" if purpose == "password" else "로그인을 마무리해 주세요",
            eyebrow=context,
            preheader=instruction,
            body=instruction,
            details_html=details,
            footer=VERIFICATION_SAFETY,
        ),
    )


def new_login_email(*, occurred_at: int, environment: str, account_url: str) -> MailContent:
    local = datetime.fromtimestamp(occurred_at, tz=KST)
    when = f"{local.year}년 {local.month}월 {local.day}일 {local:%H:%M} KST"
    body = "새로운 환경에서 ZOJ 계정에 로그인했습니다."
    footer = ("직접 로그인한 적이 없다면 계정에 등록된 인증 수단을 확인하고 비밀번호를 변경해 주세요.",)
    entries = (("로그인 시각", when), ("로그인 환경", environment or "확인되지 않음"))
    rows = "".join(
        f'<tr><th scope="row" align="left" valign="top" width="80" style="padding:12px 8px 12px 0;color:#746788;font-size:12px;line-height:1.65">{label}</th>'
        f'<td style="padding:12px 0;color:#35285e;font-size:14px;font-weight:600;line-height:1.65;overflow-wrap:anywhere;word-break:break-word">{escape(value)}</td></tr>'
        for label, value in entries
    )
    details = f"""
      <table width="100%" cellspacing="0" cellpadding="0" bgcolor="#f6f3ff" style="margin-top:24px;border:1px solid #e5def8;border-radius:12px;table-layout:fixed">
        <tbody>{rows}</tbody>
      </table>
      <table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:22px;border-spacing:0">
        <tr><td align="center" bgcolor="#6d54d8" style="border-radius:10px;mso-padding-alt:13px 21px">
          <a href="{escape(account_url)}" style="display:inline-block;border:1px solid #6d54d8;border-radius:10px;padding:12px 20px;color:#ffffff;font-size:14px;font-weight:700;line-height:1.5;text-decoration:none;mso-padding-alt:0">ZOJ 계정 확인하기&nbsp; &#8599;</a>
        </td></tr>
      </table>
    """
    return MailContent(
        subject="[ZOJ] 새로운 환경에서 로그인했습니다",
        body_text="\n".join((body, "", *(f"{label}: {value}" for label, value in entries), "", *footer, account_url)),
        body_html=_branded_email(
            title="새로운 환경에서 로그인했습니다",
            eyebrow="ZOJ 계정 보안",
            preheader="새 환경에서 ZOJ 계정에 성공적으로 로그인했습니다.",
            body=body,
            details_html=details,
            footer=footer,
        ),
    )
