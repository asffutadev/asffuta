# Member name handling — frontend handover

## Contract

The backend stores the member's full name in `name`. Registration should submit a single full-name string:

```json
{
  "name": "Temiloluwa Afolabi"
}
```

The backend also returns `firstName` and `lastName` for compatibility, but these are derived values, not separate stored fields. Frontend code should derive them from `name` so the rule is explicit and consistent.

## Split rule

Trim the full name, collapse whitespace, and split on whitespace. The first non-empty token is the greeting/first name; join all remaining tokens with one space for the remainder/last name. Do not discard middle or multi-word name parts.

```ts
export function splitMemberName(name: string) {
  const [firstName = "", ...remainingName] = name.trim().split(/\s+/).filter(Boolean);
  return {
    firstName,
    lastName: remainingName.join(" "),
  };
}
```

Examples:

| `name` | Greeting name | Remainder |
|---|---|---|
| `Temiloluwa Afolabi` | `Temiloluwa` | `Afolabi` |
| `Ada Grace Okafor` | `Ada` | `Grace Okafor` |
| `Ada` | `Ada` | empty |
| `  Ada   Grace  Okafor  ` | `Ada` | `Grace Okafor` |

This is a whitespace rule, not a cultural surname detector. Do not infer surname order from capitalization or attempt to rearrange names.

## Frontend integration tasks

- Registration: collect and submit `name`; if the UI keeps two input controls, combine them into `name` and do not send separate name fields as the source of truth.
- Greeting: derive the first token from `name`; use `Bro.` only for `gender === "Male"` and `Sis.` only for `gender === "Female"`. If gender is missing/unknown, show the first token without a title.
- Profile: edit and submit the full `name`. The backend currently accepts old `firstName`/`lastName` profile payloads temporarily and recombines them, but new frontend code should send `name`.
- Cached/authenticated users: derive from the current `name` instead of relying on persisted `firstName`/`lastName`. Keep support for existing API responses during rollout.
- Tests: cover leading/trailing and repeated whitespace, one-token names, multiple remaining tokens, and gender-based greeting titles.

## Login deployment note

The production login failure was caused by the backend selecting a nonexistent `users.first_name` column. The backend no longer requires that column, so no database migration is needed to restore login. Deploy the backend change; do not run migration `0047` solely to fix sign-in.
