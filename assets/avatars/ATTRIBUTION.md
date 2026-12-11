# Avatar attribution

All avatars in this folder were generated with the DiceBear API
(https://api.dicebear.com) and are stored in this repository for offline use.

- `pool/**` — DiceBear styles **Lorelei** (she/her group) and **Lorelei Neutral**
  (all other groups), generated via `https://api.dicebear.com/9.x/<style>/svg?seed=<group>-<age>-<n>&backgroundColor=transparent`.
  Lorelei and Lorelei Neutral are by DiceBear, licensed **CC0 1.0**
  (https://creativecommons.org/public-domain/cc0/). See `pool/index.json` for
  the group/age-group/seed mapping. Seeds are assigned randomly to conjured
  agents from their matching group.
- `../ape.svg` — DiceBear style **Critters** (by DiceBear, CC0 1.0), generated
  via `https://api.dicebear.com/10.x/critters/svg?seed=Monkey`, used as the
  extension's generated ape avatar/icon.
- Built-in panel persona faces for Mary/John/Sally/Winston/Sofia/Amelia are
  also DiceBear Lorelei (CC0), seeds equal to their names, inlined in
  `src/avatars.ts`.

DiceBear software itself is MIT licensed (Florian Körner); style licenses are
the artists' as listed at https://www.dicebear.com/licenses/ .
