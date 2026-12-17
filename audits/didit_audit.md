# Adside 1-Page Growth Audit — Didit (`didit.me`)

- **Portfolio / Context:** Batch Ventures YC Fund (YC W26) · Identity Verification & Fraud API
- **Audit Timestamp:** 2026-12-16 20:32 UTC
- **Live Headline:** Infrastructure for identity and fraud.
- **Detected Stack & Pixels:** Analytics: `Google Analytics / GTM, PostHog` | Ad Pixels: `None`

---

## 1. Executive Diagnosis: Static Creative Saturation + Zero Meta / Video Funnel

Didit has strong multi-geo paid volume (162 LinkedIn 30d ads + 20 Google Search ads), but relies almost entirely on static Single Image LinkedIn ads and TEXT-only Google Search with 0 active Meta ads.

- **Weakest Creative / Format Gap:** Format homogenization: all 8 inspected LinkedIn creatives are static image updates (0 Product Demo Video ads, 0 interactive Document/PDF benchmarks), and all 20 inspected Google creatives are TEXT-only.
- **Missing High-Intent Channel:** Meta Ad Library & LinkedIn Product-Demo Video (0 active Meta ads and 0 Meta Pixel detected on homepage to retarget dev/pricing traffic).

## 2. Multi-Channel Ad Library Scorecard

| Channel | Status | Verified Signal | Verification Link |
| :--- | :--- | :--- | :--- |
| **LinkedIn Ads** | `active` | 162 verified ads in last 30d | [Inspect LinkedIn](https://www.linkedin.com/ad-library/search?accountOwner=Didit&dateOption=last-30-days) |
| **Google Ads** | `active` | 20 creatives under Didit Identity, Inc (19), TSUNAMI INNOVATION LIMITED (1); last shown 2026-12-16 | [Inspect Google](https://adstransparency.google.com/?region=anywhere&domain=didit.me) |
| **Meta Ads** | `none_active` | 0 active Meta/Instagram ads returned for didit.me | [Inspect Meta](https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=Didit) |

### Sampled Live LinkedIn Creatives

- **Didit (YC W26)** (`Single Image Ad` · CTA: `Learn More`): *Confirme quem usa a conta no início do turno* — "Você cadastrou um entregador. É ele quem usa a conta hoje? A Didit compara uma selfie no início do turno com a do cadast…" ([ad detail](https://www.linkedin.com/ad-library/detail/1716185726))
- **Didit (YC W26)** (`Single Image Ad`): *Estimate age from a live selfie* — "Ofcom has enforced highly effective age assurance under the Online Safety Act since 25 July 2025. Didit estimates age fr…" ([ad detail](https://www.linkedin.com/ad-library/detail/1716185736))
- **Didit (YC W26)** (`Single Image Ad`): *Check it's the same worker at the start of a shift* — "You checked a worker at registration. Is it the same person turning up today? Didit matches a selfie at the start of the…" ([ad detail](https://www.linkedin.com/ad-library/detail/1716158556))
- **Didit (YC W26)** (`Single Image Ad`): *Estima la edad con una selfie* — "El decreto de entornos digitales seguros (DOF 14/10/2026) pide verificar la edad con algo más que la palabra del usuario…" ([ad detail](https://www.linkedin.com/ad-library/detail/1716158546))

## 3. Recommended 14-Day Adside Experiments

1. **LinkedIn Video Ad — 12-second SDK selfie/KYC verification walkthrough**: Replace static compliance banners with live latency & fraud-catch screen recordings.
2. **Meta Retargeting — $0.33/KYC pricing + $10 free monthly credit**: Install Meta Pixel to retarget pricing/docs developers with cost-comparison cards.
3. **Google Demand Gen / YouTube — Switch from legacy identity vendors in 1 API call**: Layer image/video remarketing alongside TEXT search to lower enterprise CAC.

## 4. Suggested Adside Setup

- **Recommended Tier:** Managed Service (10% spend, $2,500/mo min) or AI Agency ($990/mo)
- **Why it fits:** Matches Didit's existing LinkedIn/Google scale with rapid static/video creative refresh across Meta, LinkedIn, and Google.
