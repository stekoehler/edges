# Licensing

EDGES — Figure skating choreography planning
Copyright (C) 2026 Stefan Koehler

`LICENSE` holds the verbatim text of the GNU Affero General Public License v3.0. This file
describes **which parts of the repository it applies to**, because the repository is open-core:
most of it is AGPL, and one surface is not.

## Default

Unless a file says otherwise, it is licensed **AGPL-3.0-or-later**:

```
SPDX-License-Identifier: AGPL-3.0-or-later
```

This program is free software: you can redistribute it and/or modify it under the terms of the GNU
Affero General Public License as published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

EDGES is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the
implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General
Public License for more details.

You should have received a copy of the GNU Affero General Public License along with EDGES. If not,
see <https://www.gnu.org/licenses/agpl-3.0.html>.

## Scope — what is AGPL and what is not

| Path | Tier |
|------|------|
| `app/rinkside/**` | **Commercial** |
| `app/src/rinkside/**` | **Commercial** |
| `app/src/lib/**` (except `rinkside/`) | AGPL |
| `app/src/App.svelte`, `app/src/main.ts` | AGPL (Studio) |
| everything else in this repository | AGPL |

**Studio, the document model, the engine, and the storage interface are the AGPL layer.** Rinkside
is the boards surface for a phone and is a separate commercial tier; its source is published here
for transparency and review, **not** under the AGPL grant. Commercial modules carry the header:

```
/** @commercial Rinkside surface — see app/rinkside/README.md */
```

The dependency direction is one-way and enforced in CI: the commercial surface imports the AGPL
core through narrow read and control seams, and the AGPL core never imports commercial modules.
`app/rinkside/README.md` documents those seams and the checks that hold the line.

Being in this repository does not place a commercial file under the AGPL. If you intend to rely on
the AGPL grant for any file, check the table above and the file's own header first.

## Commercial licensing

Separate terms may be available for uses not compatible with the AGPL, including deploying the
Rinkside boards surface. Contact <hello.edges.studio@gmail.com>.

## Third-party components

See `THIRD_PARTY_NOTICES` for attribution requirements covering bundled fonts and dependencies, and
`docs/DEPENDENCY_LICENSE_INVENTORY.md` for the full dependency license audit.
