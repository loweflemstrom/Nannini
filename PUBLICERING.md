# Publicering till Cloudflare

## En knapp för båda versionerna

I GitHub-repot öppnar du **Actions → Publicera Desktop + Mobil → Run workflow**.

Arbetsflödet triggar ett Cloudflare-bygge för varje gren:

- `main` publicerar desktopversionen i Cloudflare Worker `nannini`.
- `mobile-responsive` uppdaterar mobilversionens Cloudflare-preview. Desktop-Workern skickar mobilbesökare dit.

Arbetsflödet ändrar inga webbplatsfiler; det skapar bara en tom publiceringscommit på respektive gren. Cloudflare hanterar själva bygget och publiceringen.

## Domänen nannini.se

En Cloudflare-zon på Free-planen är förberedd. DNS-poster har importerats från Strato, men Cloudflare är ännu inte aktiv namnserver för domänen. De tilldelade namnservrarna är:

- `elisabeth.ns.cloudflare.com`
- `hasslo.ns.cloudflare.com`

När Strato-inloggningen finns tillgänglig behöver namnservrarna bytas där. Kontrollera samtidigt att e-postposterna (MX, TXT och SRV) finns kvar. Nuvarande namnservrar är `shade13.rzone.de` och `shades14.rzone.de`.

När Cloudflare visar zonen som aktiv ska Worker `nannini` få anpassade domäner för `nannini.se` och `www.nannini.se` under **Workers & Pages → nannini → Settings → Domains & Routes**. Lägg inte till dem innan zonen är aktiv.
