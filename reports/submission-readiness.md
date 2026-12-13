# Submission gate

The employer's four-page *TDD Kata: Event Ticket Booking System* was checked against the assessment email. Its receipt was December 10, 2026 at 21:35:14 IST. The root commit was December 11 at 11:44:34 IST. SHA-256 of the inspected PDF was `ccd6799dd88f1c8dfdbfd058e3951bba6521731338df29fc51dda96fc094a409`. The expanded development request in `docs/ai-usage/assessment.txt` adds engineering goals. See the [requirements matrix](../docs/requirements-traceability.md) for the distinction.

## What the candidate must do

| Remaining item | Acceptance evidence |
|---|---|
| Complete original conversations | Every development and audit session listed in [the archive inventory](../docs/ai-usage/README.md) has a complete native record or an employer-accepted equivalent. Review privacy before sharing. |
| Personal review and AI reflection | Complete the [unchecked review](../docs/personal-review-checklist.md) yourself. In the README’s **My AI Usage** section, explain how AI affected your own workflow, one decision you checked and what you personally verified. Record only work you performed. |
| Final artifact | Commit the approved exports and reflection. Produce and restore the bundle below or provide the approved public repository link. |
| Delivery | Use the upload route in the employer's PDF for a bundle and submit through the Google Form from the assessment email. The stated deadline is **December 13, 2026, 10:00 PM IST**. Only the candidate can confirm receipt. |

Hosted GitHub Actions, a public deployment and CD are optional. None has a verified public result from this audit. The private upload and form links remain in the original employer correspondence.

## Bundle commands

After reviewing the precise staged files, commit the final records on the submission branch. Use honest authorship and the prescribed trailer on any additional AI-assisted commit. Then run these commands from the repository root in Bash. The temporary checkout must have the same commit and committed files as the source.

```bash
set -eu
test -z "$(git status --porcelain)"
git bundle create Nitish-Kumar-Choudhary.bundle --all
git bundle verify Nitish-Kumar-Choudhary.bundle
restored=$(mktemp -d)
git clone --branch main Nitish-Kumar-Choudhary.bundle "$restored/foyer"
test "$(git rev-parse HEAD)" = "$(git -C "$restored/foyer" rev-parse HEAD)"
git -C "$restored/foyer" fsck --full
git -C "$restored/foyer" ls-tree -r --name-only HEAD docs/ai-usage
git -C "$restored/foyer" ls-tree --name-only HEAD apps docs reports README.md
```

Inspect the restored archive inventory and open the actual exports. A successful Git integrity check alone cannot establish whether the original conversations are complete. The final bundle is pending these prerequisites.
