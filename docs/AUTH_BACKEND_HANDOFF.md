# Authentication Backend Handoff

## Kade sme sega

- Imame edna sign-in forma za workers, managers i admins.
- Workerot ostava prazen username i vnesuva PIN.
- Manager/admin vnesuva username i password.
- Frontendot momentalno koristi simulirana `signIn()` funkcija i `sessionStorage`.
- Simuliraniot response sodrzi:
  - `accessMode`
  - `employee`
  - `session`
- `accessMode` e `worker` ili `management`.
- Spored `accessMode`, frontendot go prakja korisnikot na `/work` ili `/management`.
- Worker i management rutite se zastiteni so poseben frontend route guard.

## Sto treba da se adaptira

- Da se napravi edna ruta: `POST /api/auth/sign-in`.
- Worker request:

  ```json
  { "username": null, "credential": "PIN" }
  ```

- Manager/admin request:

  ```json
  { "username": "username", "credential": "password" }
  ```

- Za worker login, backendot treba da go pronajde vraboteniot preku PIN i da vrati employee ID i name.
- Worker login treba da kreira `WORK` session.
- Manager/admin login treba da kreira `MANAGEMENT` session.
- Response formatot treba da sodrzi `accessMode`, `employee` i `session`.
- Da se napravi `GET /api/auth/session` za proverka na aktivnata sesija pri otvaranje ili refresh na protected stranica.
- Ako nema validna sesija, rutata treba da vrati `401`.
- Simuliraniot `sessionStorage` treba da se zameni so secure `HttpOnly` cookie.
- Backendot mora da gi proveruva dozvolite na sekoj protected API povik. Frontend route guardot e samo za navigacija.
- Login rutata treba da ima rate limiting i privremen lockout po povekje neuspesni obidi.
