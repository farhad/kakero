# Backend Test Cases

- `given kicker and keeper choose same zone when resolving round then goalkeeper earns save`
- `given kicker and keeper choose different zones when resolving round then kicker scores`
- `given a new match when rounds alternate then player roles switch each round`
- `given five resolved rounds when checking completion then match is complete`
- `given a cpu seed when choosing zone then it returns one of nine zones`
- `given defaults when config is loaded then redis and postgres defaults are present`
- Live Docker smoke: WebSocket joins queue, receives CPU fallback match from Redis-backed matchmaking, submits a zone, and receives a resolved round.
