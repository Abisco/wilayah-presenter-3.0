# AI Policy

AI is future-phase functionality. It must be planned early but shipped late.

## Default State

- Guest-local users: AI disabled.
- Individual users: AI disabled unless explicitly approved.
- Mosque workspaces: AI disabled until platform super admin enables it.
- Public publishing: AI cannot approve content.

## Entitlements

AI access should be controlled by:

- account/workspace status
- allowed use cases
- monthly request limit
- monthly token or dollar limit
- optional daily limit
- platform kill switch

Suggested initial mosque values to discuss:

- conservative: 100 requests/month, $5 cap
- normal beta: 500 requests/month, $20 cap
- trusted partner: 2,000 requests/month, $50 cap

The platform super admin should be able to adjust these without code changes.

## Allowed Future Use Cases

- source search expansion
- audio-to-corpus matching when local matching is insufficient
- slide break suggestions
- layout suggestions
- translation draft assistance
- import cleanup
- moderation assistance

## Prohibited Behavior

- no AI direct-to-live
- no AI direct-to-publication
- no invented religious citations
- no generated Quran/hadith/dua/ziyarat source text
- no hidden AI usage
- no uncapped AI usage
- no microphone/audio upload without explicit operator or workspace consent
- no audio-derived suggestion going live by default without operator action

## Provider Boundary

Use `AiProviderAdapter` so the app can switch between OpenAI and future models.

UI code should call application services, not model SDKs.

## Prompt Policy

System prompts must state:

- this is a Shia Ithna Ashari mosque presentation tool
- religious claims require caution
- source text must not be invented
- generated output is draft-only
- operator review is required

## Analytics

Track AI usage at aggregate/product level:

- use case
- workspace or personal scope
- success/failure
- tokens/cost estimate
- whether output was accepted

Do not log sensitive religious/private notes without explicit policy.
