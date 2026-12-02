# UniEvents Web API — Endpoints (A4)

Base URL (development): `https://localhost:7244`
Sign-in: `POST /api/auth/login` returns a JWT. Send it on every protected call as
`Authorization: Bearer <token>`. The token lasts 1 hour.
Errors are returned as ProblemDetails JSON (`401` not signed in, `403` wrong role, `400` invalid data, `404` not found, `409` conflict).

## Auth — `AuthController`
| Method | Route | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Anyone | Create a student account |
| POST | `/api/auth/login` | Anyone | Sign in, returns token + account |

## Events — `EventsController`
| Method | Route | Who | Purpose |
|---|---|---|---|
| GET | `/api/events` | Anyone | List approved events |
| GET | `/api/events/{id}` | Anyone | Event details |
| GET | `/api/events/my-events` | Student | Events I joined |
| POST | `/api/events/{id}/join` | Student | Join an event (capacity checked) |
| POST | `/api/events/{id}/leave` | Student | Leave an event |
| GET | `/api/events/organized` | Organizer | Events I created, with status and reject reason |
| POST | `/api/events` | Organizer | Create an event (starts as Pending) |
| PUT | `/api/events/{id}` | Organizer | Edit my event |
| POST | `/api/events/{id}/cancel` | Organizer | Cancel my event |
| POST | `/api/events/{id}/poster` | Organizer | Upload a poster image |
| GET | `/api/events/{id}/attendees` | Organizer | Attendee list |
| POST | `/api/events/{id}/attendees/{userId}/check-in` | Organizer | Mark attendee as present |

## Categories — `CategoriesController`
| Method | Route | Who | Purpose |
|---|---|---|---|
| GET | `/api/categories` | Anyone | List categories |
| POST | `/api/categories` | Admin | Add a category |
| PUT | `/api/categories/{id}` | Admin | Rename a category |
| DELETE | `/api/categories/{id}` | Admin | Delete a category |

## Admin — `AdminController` (all require Admin)
| Method | Route | Purpose |
|---|---|---|
| GET | `/api/admin/users` | List users |
| PUT | `/api/admin/users/{id}` | Change a user's role or active status |
| GET | `/api/admin/events/pending` | Events waiting for approval |
| POST | `/api/admin/events/{id}/approve` | Approve an event |
| POST | `/api/admin/events/{id}/reject` | Reject an event with a reason |
| GET | `/api/admin/reports` | Registrations and attendance per event |

Try the endpoints from Visual Studio with `backend/UniEventsAPI/UniEventsAPI.http`, or from Swagger UI at `/swagger`.
