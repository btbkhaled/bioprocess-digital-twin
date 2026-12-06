# Parameter provenance

## Experimental anchor

Millard P., Enjalbert B., Uttenweiler-Joseph S., Portais J.-C., Letisse F. *Control and regulation of acetate overflow
in Escherichia coli.* eLife 2021;10:e63661. DOI [10.7554/eLife.63661](https://doi.org/10.7554/eLife.63661).

The three batch files were retrieved from the paper's open code repository
[`MetaSys-LISBP/acetate_regulation`](https://github.com/MetaSys-LISBP/acetate_regulation), which is GPLv3. The data
are part of the eLife article (CC BY 4.0). Columns: time (h), Ace (mM), X (g/L), Glc (mM), Ace enrichment.

## Fitted parameters

| Parameter | Value | Unit | Source |
|---|---:|---|---|
| μmax | 0.9171 | 1/h | fitted |
| Ks | 0.1029 | g/L | fitted |
| Yxs | 0.4498 | g DW/g glucose | fitted |
| Ki acetate | 8.637 | g/L | fitted |
| Acetate exponent n | 0.2556 | — | fitted |
| Y acetate | 0.6437 | g acetate/g glucose | fitted |
| qS,crit | 1.1787 | g glucose/g DW/h | fitted |
| qA,max | 0.7507 | g acetate/g DW/h | fitted |

Fixed at documented values: mS = 0.02 g/gDW/h, kd = 0.01 1/h, KA = 0.5 g/L. The bounds and objective are exported in
`dashboard/src/data/kinetics.json` and reported in the technical report.

## Illustrative parameters

| Parameter | Value | Status |
|---|---:|---|
| α | 0.015 g product/g DW | illustrative |
| β | 0.0025 g product/g DW/h | illustrative |
| kdeg | 0.003 1/h | illustrative |
| kLa,ref | 1200 1/h | illustrative bench-scale reference |
| rpm exponent | 1.5 | literature-style power law |
| vvm exponent | 0.5 | literature-style power law |

The kLa correlation follows the structure of common stirred-tank correlations (Van't Riet, 1979) but the reference
value and exponents are not a scale-up claim.

## Synthetic data

The fault benchmark is generated from the same model family with parameter variability and five injected fault
families. It is not experimental data and is labelled SYNTHETIC throughout the dashboard.

## What is not used

- No industrial batch records.
- No Raman or off-gas measurements.
- No recombinant product titres.
- No GMP or regulatory data.
- No patient or clinical data.
