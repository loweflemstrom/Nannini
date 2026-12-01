# Publicering till Cloudflare

## En knapp för båda versionerna

I GitHub-repot öppnar du **Actions → Publicera Desktop + Mobil → Run workflow** och väljer **Run workflow**.

Arbetsflödet triggar Cloudflares befintliga Git-byggen för respektive gren:

- `main` publicerar desktopversionen i Cloudflare Worker `nannini`.
- `mobile-responsive` uppdaterar mobilversionens Cloudflare-preview. Desktop-Workern skickar mobilbesökare dit.

Arbetsflödet skapar en tom publiceringscommit på varje gren så att Cloudflare får en ny push att bygga. Inga webbplatsfiler ändras. Kontrollera båda byggresultaten i Cloudflare/GitHub efter körningen.

## Domänen nannini.se

En Cloudflare-zon på Free-planen är förberedd. DNS-poster har importerats från Strato, men Cloudflare är ännu inte aktiv namnserver för domänen. Cloudflare har tilldelat:

- `elisabeth.ns.cloudflare.com`
- `hasslo.ns.cloudflare.com`

Nuvarande namnservrar hos Strato är:

- `shades13.rzone.de`
- `docks20.rzone.de`

När Strato-inloggningen finns tillgänglig byter du där ut de två nuvarande namnservrarna mot Cloudflares två tilldelade namnservrar. Kontrollera att e-postposterna (MX, TXT och SRV) fortfarande finns i Cloudflare DNS innan bytet. Aktivera inte DNSSEC hos Strato under bytet.

När Cloudflare visar zonen som aktiv ska Worker `nannini` få anpassade domäner för `nannini.se` och `www.nannini.se` under **Workers & Pages → nannini → Settings → Domains & Routes**. Lägg inte till dem innan zonen är aktiv.
