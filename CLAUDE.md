# GreenAfford Criteria Checker (GACC)

Read [ARCHITECTURE.md](ARCHITECTURE.md) before changing code. The MVP is one Next.js app on Vercel with no backend, no database and no login. Domain logic in `lib/` is pure TypeScript; criteria and factors are typed config in `config/`.

Work is tracked as GitHub issues in `koklaikuan-asli/Green-Building-Criteria`; issue #27 lists them in build order.

## Building a ticket

1. Read the issue with `gh issue view <N>`: its Scope, Acceptance criteria and Depends on. Don't start a ticket whose dependencies are still open without saying so.
2. Work on a branch named `<N>-short-description`, one ticket per branch.
3. Build only what the ticket asks for.
4. **Review with Sonnet before the pull request.** Run the `sonnet-reviewer` agent with the issue number. Fix every **Blocking** finding, then run the reviewer again. Repeat until it returns **Approve**. Nits are optional.
5. Open the pull request with `Closes #<N>` and the template filled in, then run the `sonnet-reviewer` agent once more so its approval is posted on the pull request.
6. Don't merge a pull request whose latest Sonnet review comment says **Changes requested**, or that has no Sonnet review.

The review rules are in [.github/REVIEW_GUIDE.md](.github/REVIEW_GUIDE.md).
