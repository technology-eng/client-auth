# client-auth

Sign-in frontend for Smytten IAM. Served at https://cokeanalysis.smyttenpulse.ai/auth/.

## Routes

| Route | Page | Sign-in | API |
|---|---|---|---|
| /auth/login | Sign in (`?next=` allowed hosts only) | no | POST auth/login |
| /auth/forgot | Forgot password | no | POST auth/forgot-password |
| /auth/reset/:token | Set new password | no | GET auth/reset-password/:t · POST auth/reset-password |
| /auth/invite/:token | Accept invite: shows email + projects, name, password twice; signs in and goes to /projects. Expired or used link: "ask your admin". | no | GET auth/invite/:t · POST auth/invite/accept |
| /auth/projects | Project picker (Manage access link for admins) | yes | GET me · POST me/projects/:code/open · me/access-requests |
| /auth/profile | Profile, password, sign out everywhere | yes | GET/PATCH me · POST me/password · POST me/logout-all |

API types live in `src/api/types.ts` (mirrors `iam/openapi.yaml` and `iam/ADMIN_API_SPEC.md`). Every non-GET sends `X-Project: IAM` (axios interceptor in `src/services/api.ts`).

## Dev
- Needs iam_service running on :5010.
- `npm install && npm run dev` (http://localhost:5173/auth/). `/iam` is proxied to :5010.
- Dev users (seeded by the backend): `super@dev.local`, `cokeadmin@dev.local`, `user@dev.local`, password `devpass-12345`.

## Check
- `npx tsc --noEmit -p tsconfig.app.json` (the root tsconfig only holds references).
- `npm run build` writes to `dist/` (base `/auth/`).

## Env
- `VITE_IAM_API_BASE` (default `/iam/v1`)
- `VITE_IAM_ADMIN_URL` (default `/iam-admin/`)
