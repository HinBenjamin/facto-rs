// Example data from the R package FactoMineR.

export const EXAMPLES = {
  // `decathlon`: 41 athletes; the 10 events are active, rank, points and competition supplementary, as in ?PCA.
  decathlon: {
    method: "pca",
    active: ["100m", "Long.jump", "Shot.put", "High.jump", "400m", "110m.hurdle", "Discus", "Pole.vault", "Javeline", "1500m"],
    sup: ["Rank", "Points", "Competition"],
    colour: "Competition",
    csv: `athlete,100m,Long.jump,Shot.put,High.jump,400m,110m.hurdle,Discus,Pole.vault,Javeline,1500m,Rank,Points,Competition
SEBRLE,11.04,7.58,14.83,2.07,49.81,14.69,43.75,5.02,63.19,291.7,1,8217,Decastar
CLAY,10.76,7.4,14.26,1.86,49.37,14.05,50.72,4.92,60.15,301.5,2,8122,Decastar
KARPOV,11.02,7.3,14.77,2.04,48.37,14.09,48.95,4.92,50.31,300.2,3,8099,Decastar
BERNARD,11.02,7.23,14.25,1.92,48.93,14.99,40.87,5.32,62.77,280.1,4,8067,Decastar
YURKOV,11.34,7.09,15.19,2.1,50.42,15.31,46.26,4.72,63.44,276.4,5,8036,Decastar
WARNERS,11.11,7.6,14.31,1.98,48.68,14.23,41.1,4.92,51.77,278.1,6,8030,Decastar
ZSIVOCZKY,11.13,7.3,13.48,2.01,48.62,14.17,45.67,4.42,55.37,268,7,8004,Decastar
McMULLEN,10.83,7.31,13.76,2.13,49.91,14.38,44.41,4.42,56.37,285.1,8,7995,Decastar
MARTINEAU,11.64,6.81,14.57,1.95,50.14,14.93,47.6,4.92,52.33,262.1,9,7802,Decastar
HERNU,11.37,7.56,14.41,1.86,51.1,15.06,44.99,4.82,57.19,285.1,10,7733,Decastar
BARRAS,11.33,6.97,14.09,1.95,49.48,14.48,42.1,4.72,55.4,282,11,7708,Decastar
NOOL,11.33,7.27,12.68,1.98,49.2,15.29,37.92,4.62,57.44,266.6,12,7651,Decastar
BOURGUIGNON,11.36,6.8,13.46,1.86,51.16,15.67,40.49,5.02,54.68,291.7,13,7313,Decastar
Sebrle,10.85,7.84,16.36,2.12,48.36,14.05,48.72,5,70.52,280.01,1,8893,OlympicG
Clay,10.44,7.96,15.23,2.06,49.19,14.13,50.11,4.9,69.71,282,2,8820,OlympicG
Karpov,10.5,7.81,15.93,2.09,46.81,13.97,51.65,4.6,55.54,278.11,3,8725,OlympicG
Macey,10.89,7.47,15.73,2.15,48.97,14.56,48.34,4.4,58.46,265.42,4,8414,OlympicG
Warners,10.62,7.74,14.48,1.97,47.97,14.01,43.73,4.9,55.39,278.05,5,8343,OlympicG
Zsivoczky,10.91,7.14,15.31,2.12,49.4,14.95,45.62,4.7,63.45,269.54,6,8287,OlympicG
Hernu,10.97,7.19,14.65,2.03,48.73,14.25,44.72,4.8,57.76,264.35,7,8237,OlympicG
Nool,10.8,7.53,14.26,1.88,48.81,14.8,42.05,5.4,61.33,276.33,8,8235,OlympicG
Bernard,10.69,7.48,14.8,2.12,49.13,14.17,44.75,4.4,55.27,276.31,9,8225,OlympicG
Schwarzl,10.98,7.49,14.01,1.94,49.76,14.25,42.43,5.1,56.32,273.56,10,8102,OlympicG
Pogorelov,10.95,7.31,15.1,2.06,50.79,14.21,44.6,5,53.45,287.63,11,8084,OlympicG
Schoenbeck,10.9,7.3,14.77,1.88,50.3,14.34,44.41,5,60.89,278.82,12,8077,OlympicG
Barras,11.14,6.99,14.91,1.94,49.41,14.37,44.83,4.6,64.55,267.09,13,8067,OlympicG
Smith,10.85,6.81,15.24,1.91,49.27,14.01,49.02,4.2,61.52,272.74,14,8023,OlympicG
Averyanov,10.55,7.34,14.44,1.94,49.72,14.39,39.88,4.8,54.51,271.02,15,8021,OlympicG
Ojaniemi,10.68,7.5,14.97,1.94,49.12,15.01,40.35,4.6,59.26,275.71,16,8006,OlympicG
Smirnov,10.89,7.07,13.88,1.94,49.11,14.77,42.47,4.7,60.88,263.31,17,7993,OlympicG
Qi,11.06,7.34,13.55,1.97,49.65,14.78,45.13,4.5,60.79,272.63,18,7934,OlympicG
Drews,10.87,7.38,13.07,1.88,48.51,14.01,40.11,5,51.53,274.21,19,7926,OlympicG
Parkhomenko,11.14,6.61,15.69,2.03,51.04,14.88,41.9,4.8,65.82,277.94,20,7918,OlympicG
Terek,10.92,6.94,15.15,1.94,49.56,15.12,45.62,5.3,50.62,290.36,21,7893,OlympicG
Gomez,11.08,7.26,14.57,1.85,48.61,14.41,40.95,4.4,60.71,269.7,22,7865,OlympicG
Turi,11.08,6.91,13.62,2.03,51.67,14.26,39.83,4.8,59.34,290.01,23,7708,OlympicG
Lorenzo,11.1,7.03,13.22,1.85,49.34,15.38,40.22,4.5,58.36,263.08,24,7592,OlympicG
Karlivans,11.33,7.26,13.3,1.97,50.54,14.98,43.34,4.5,52.92,278.67,25,7583,OlympicG
Korkizoglou,10.86,7.07,14.81,1.94,51.16,14.96,46.07,4.7,53.05,317,26,7573,OlympicG
Uldal,11.23,6.99,13.53,1.85,50.95,15.09,43.01,4.5,60,281.7,27,7495,OlympicG
Casarsa,11.36,6.68,14.92,1.94,53.2,15.39,48.66,4.4,58.62,296.12,28,7404,OlympicG`,
  },
  // `poison`: food eaten and symptoms of 55 children; the 11 questions are active, age, time, sickness and sex
  // supplementary, as in ?MCA.
  poison: {
    method: "mca",
    active: ["Nausea", "Vomiting", "Abdominals", "Fever", "Diarrhae", "Potato", "Fish", "Mayo", "Courgette", "Cheese", "Icecream"],
    sup: ["Age", "Time", "Sick", "Sex"],
    colour: "Sick",
    csv: `Age,Time,Sick,Sex,Nausea,Vomiting,Abdominals,Fever,Diarrhae,Potato,Fish,Mayo,Courgette,Cheese,Icecream
9,22,Sick_y,F,Nausea_y,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
5,0,Sick_n,F,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_n,Icecream_y
6,16,Sick_y,F,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
9,0,Sick_n,F,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_n,Courg_y,Cheese_y,Icecream_y
7,14,Sick_y,M,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
72,9,Sick_y,M,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_n,Mayo_y,Courg_y,Cheese_y,Icecream_y
5,16,Sick_y,F,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
10,8,Sick_y,F,Nausea_y,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
5,20,Sick_y,M,Nausea_y,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
11,12,Sick_y,M,Nausea_n,Vomit_y,Abdo_n,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
7,17,Sick_y,F,Nausea_y,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
10,16,Sick_y,F,Nausea_n,Vomit_y,Abdo_y,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
36,19,Sick_y,F,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
9,0,Sick_n,F,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_n,Courg_y,Cheese_y,Icecream_y
8,0,Sick_n,M,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_n,Courg_y,Cheese_n,Icecream_y
6,6,Sick_y,F,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
7,10,Sick_y,M,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_n,Icecream_y
5,15,Sick_y,M,Nausea_y,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
11,14,Sick_y,F,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
11,0,Sick_n,F,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_n,Courg_y,Cheese_y,Icecream_y
10,18,Sick_y,M,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
8,14,Sick_y,F,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_n
8,21,Sick_y,F,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_n,Cheese_y,Icecream_y
11,13,Sick_y,M,Nausea_n,Vomit_y,Abdo_y,Fever_n,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
45,10,Sick_y,F,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_n,Icecream_y
9,0,Sick_n,M,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
5,12,Sick_y,F,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
85,9,Sick_y,M,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_n,Courg_n,Cheese_y,Icecream_y
88,0,Sick_n,F,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
79,17,Sick_y,F,Nausea_y,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
9,9,Sick_y,F,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_n,Courg_y,Cheese_y,Icecream_y
6,0,Sick_n,M,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_n,Courg_y,Cheese_n,Icecream_y
8,0,Sick_n,F,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
8,0,Sick_n,M,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
7,15,Sick_y,F,Nausea_y,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_n,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
9,19,Sick_y,M,Nausea_y,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
9,11,Sick_y,M,Nausea_y,Vomit_n,Abdo_y,Fever_n,Diarrhea_y,Potato_n,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
6,0,Sick_n,F,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_n,Cheese_n,Icecream_y
5,17,Sick_y,M,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_n,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
6,16,Sick_y,M,Nausea_y,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
4,12,Sick_y,M,Nausea_y,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
7,0,Sick_n,M,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
82,20,Sick_y,F,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
5,4,Sick_y,F,Nausea_y,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_n,Cheese_y,Icecream_n
5,20,Sick_y,M,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_n,Cheese_y,Icecream_y
6,16,Sick_y,M,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
10,0,Sick_n,M,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_n,Courg_y,Cheese_y,Icecream_n
83,0,Sick_n,M,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
8,0,Sick_n,F,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
7,22,Sick_y,F,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
10,0,Sick_n,M,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_n,Courg_y,Cheese_y,Icecream_y
11,17,Sick_y,M,Nausea_n,Vomit_n,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
6,0,Sick_n,F,Nausea_n,Vomit_n,Abdo_n,Fever_n,Diarrhea_n,Potato_y,Fish_y,Mayo_n,Courg_y,Cheese_n,Icecream_n
10,19,Sick_y,M,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_n,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y
7,14,Sick_y,M,Nausea_n,Vomit_y,Abdo_y,Fever_y,Diarrhea_y,Potato_y,Fish_y,Mayo_y,Courg_y,Cheese_y,Icecream_y`,
  },
  // `children`: answers to an open question by education level, the age groups and the last 4 answers being supplementary (as in ?CA).
  children: {
    method: "ca",
    sup: ["thirty", "fifty", "more_fifty"],
    supRows: ["comfort", "disagreement", "world", "to_live"],
    csv: `,unqualified,cep,bepc,high_school_diploma,university,thirty,fifty,more_fifty
money,51,64,32,29,17,59,66,70
future,53,90,78,75,22,115,117,86
unemployment,71,111,50,40,11,79,88,177
circumstances,1,7,5,5,4,9,8,5
hard,7,11,4,3,2,2,17,18
economic,7,13,12,11,11,18,19,17
egoism,21,37,14,26,9,14,34,61
employment,12,35,19,6,7,21,30,28
finances,10,7,7,3,1,8,12,8
war,4,7,7,6,2,7,6,13
housing,8,22,7,10,5,10,27,17
fear,25,45,38,38,13,48,59,52
health,18,27,20,19,9,13,29,53
work,35,61,29,14,12,30,63,58
comfort,2,4,3,1,4,,,
disagreement,2,8,2,5,2,,,
world,1,5,4,6,3,,,
to_live,3,3,1,3,4,,,`,
  },
  // `wine`: 21 Loire wines rated by tasters; the ratings form 4 groups, origin and overall judgement are
  // supplementary, as in ?MFA.
  wine: {
    method: "mfa",
    groups: [
      { name: { en: "Odour at rest", fr: "Odeur au repos" }, vars: ["Odor.Intensity.before.shaking", "Aroma.quality.before.shaking", "Fruity.before.shaking", "Flower.before.shaking", "Spice.before.shaking"] },
      { name: { en: "Visual", fr: "Aspect visuel" }, vars: ["Visual.intensity", "Nuance", "Surface.feeling"] },
      { name: { en: "Odour after shaking", fr: "Odeur après agitation" }, vars: ["Odor.Intensity", "Quality.of.odour", "Fruity", "Flower", "Spice", "Plante", "Phenolic", "Aroma.intensity", "Aroma.persistency", "Aroma.quality"] },
      { name: { en: "Taste", fr: "Goût" }, vars: ["Attack.intensity", "Acidity", "Astringency", "Alcohol", "Balance", "Smooth", "Bitterness", "Intensity", "Harmony"] },
    ],
    sup: ["Label", "Soil", "Overall.quality", "Typical"],
    colour: "Label",
    csv: `wine,Label,Soil,Odor.Intensity.before.shaking,Aroma.quality.before.shaking,Fruity.before.shaking,Flower.before.shaking,Spice.before.shaking,Visual.intensity,Nuance,Surface.feeling,Odor.Intensity,Quality.of.odour,Fruity,Flower,Spice,Plante,Phenolic,Aroma.intensity,Aroma.persistency,Aroma.quality,Attack.intensity,Acidity,Astringency,Alcohol,Balance,Smooth,Bitterness,Intensity,Harmony,Overall.quality,Typical
2EL ,Saumur,Env1,3.074,3,2.714,2.28,1.96,4.321,4,3.269,3.407,3.308,2.885,2.32,1.84,2,1.65,3.259,2.963,3.2,2.963,2.107,2.429,2.5,3.25,2.731,1.926,2.857,3.143,3.393,3.25
1CHA,Saumur,Env1,2.964,2.821,2.375,2.28,1.68,3.222,3,2.808,3.37,3,2.56,2.44,1.739,2,1.381,2.962,2.808,2.926,3.036,2.107,2.179,2.654,2.926,2.5,1.926,2.893,2.964,3.214,3.036
1FON,Bourgueuil,Env1,2.857,2.929,2.56,1.96,2.077,3.536,3.393,3,3.25,2.929,2.769,2.192,2.25,1.75,1.25,3.077,2.8,3.077,3.222,2.179,2.25,2.643,3.321,2.679,2,3.074,3.143,3.536,3.179
1VAU,Chinon,Env2,2.808,2.593,2.417,1.913,2.16,2.893,2.786,2.538,3.16,2.88,2.391,2.083,2.167,2.304,1.476,2.542,2.583,2.478,2.704,3.179,2.185,2.5,2.333,1.68,1.963,2.462,2.038,2.464,2.25
1DAM,Saumur,Reference,3.607,3.429,3.154,2.154,2.04,4.393,4.036,3.385,3.536,3.36,3.16,2.231,2.148,1.762,1.6,3.615,3.296,3.462,3.464,2.571,2.536,2.786,3.464,3.036,2.071,3.643,3.643,3.741,3.444
2BOU,Bourgueuil,Reference,2.857,3.111,2.577,2.04,2.077,4.464,4.259,3.407,3.179,3.385,2.8,2.24,2.148,1.75,1.476,3.214,3.148,3.321,3.286,2.393,2.643,2.857,3.286,2.857,2.179,3.464,3.5,3.643,3.393
1BOI,Bourgueuil,Reference,3.214,3.222,2.962,2.115,2.04,4.143,3.929,3.25,3.429,3.5,3.038,2.2,2.385,1.826,1.476,3.25,3.222,3.385,3.393,2.607,2.607,2.778,3.464,2.857,1.929,3.643,3.556,3.714,3.357
3EL ,Saumur,Env1,3.12,2.852,2.5,2.2,2.185,4.214,3.857,3.077,3.654,3.077,2.52,2.32,2.444,2.08,1.905,3.28,3.16,2.962,3.25,2.179,2.63,2.778,3.179,2.786,2,3.321,3.296,3.393,3.071
DOM1,Chinon,Env1,2.857,2.815,2.808,1.923,2.074,4.037,3.893,3.28,3.357,3.346,3,2.04,2.125,1.875,1.524,3.148,2.893,3.308,3.286,2.286,2.407,2.741,3.143,2.821,1.964,3.148,3.286,3.2,3.5
1TUR,Saumur,Env2,2.893,3,2.571,1.846,1.68,3.704,3.407,3.111,3.222,3.259,2.926,2.04,2.042,2,1.773,3.077,2.704,2.778,2.893,2.357,2.25,2.704,3.214,2.5,2.185,2.857,2.963,3.179,2.964
4EL ,Saumur,Env2,3.25,3.286,2.714,1.926,1.962,3.857,3.643,3.259,3.607,3.385,2.889,2.115,2.16,1.955,1.571,3.286,3.036,3.222,3.321,2.429,2.571,2.893,3.192,2.857,2.214,3.357,3.071,3.571,3.5
PER1,Saumur,Env2,3.393,3.179,2.769,2.038,1.92,4.714,4.5,3.321,3.481,3.385,2.962,2,2.2,2.042,1.545,3.321,3.071,3.143,3.357,2.429,2.607,2.821,3.107,2.889,2.037,3.25,3.393,3.148,3.556
2DAM,Saumur,Reference,3.179,3.286,2.778,2.231,1.76,4.222,4.071,3.462,3.481,3.423,2.963,2.269,2.154,1.957,1.571,3.481,3.259,3.269,3.393,2.286,2.5,2.821,3.5,3.286,2,3.407,3.643,3.571,3.929
1POY,Saumur,Reference,3.071,3.107,2.731,2.12,1.8,4.714,4.536,3.429,3.357,3.444,2.885,2.12,2.346,1.826,1.55,3.269,3.08,3.192,3.519,2.111,2.536,2.778,3.444,3.231,2.071,3.667,3.786,3.929,3.481
1ING,Bourgueuil,Env1,3.107,3.143,2.846,2.185,1.962,4.071,3.893,3.462,3.357,3.37,2.846,2.24,2.28,1.75,1.524,3.333,3.037,3.37,3.185,2.286,2.643,2.929,3.286,2.821,2.107,3.321,3.296,3.643,3.296
1BEN,Bourgueuil,Reference,2.929,3.179,2.852,2,2.037,3.889,3.429,3.143,3.286,3.308,3.115,2.269,2,1.917,1.4,3.04,2.96,3.2,3.393,2.393,2.357,2.704,3.321,3,2,3.214,3.214,3.75,3.571
2BEA,Chinon,Reference,3.036,3.179,3.037,2.231,1.667,3.786,3.607,3.357,3.444,3.5,3.185,2.16,2.24,1.913,1.75,3.52,3.296,3.462,3.071,2.571,2.321,2.929,3.333,2.821,2.143,3.321,3.25,3.536,3.269
1ROC,Chinon,Env2,3.071,2.926,2.741,2,1.88,3.679,3.393,3.192,3.37,3.36,2.963,2.308,1.917,2,1.429,3.25,2.92,2.88,3.071,2.393,2.321,2.821,3.143,2.607,2.143,3.037,3.074,3.464,3.444
2ING,Bourgueuil,Env1,2.643,2.786,2.536,1.889,1.808,2.607,2.536,2.444,2.889,2.8,2.5,1.962,2.111,2.08,1.318,2.68,2.308,2.556,2.179,2.25,1.964,2.25,2.464,1.821,1.679,2.179,2.107,2.37,2.321
T1  ,Saumur,Env4,3.696,3.192,2.833,1.826,2.385,4.321,4,3.333,3.737,3.08,2.833,1.773,2.44,2.292,1.571,3.437,2.958,2.6,2.963,2.407,2.643,2.963,2.571,2.071,2.222,3.037,2.741,2.643,2.571
T2  ,Saumur,Env4,3.708,2.926,2.52,2.04,2.667,4.321,4.107,3.259,3.727,2.885,2.6,2.083,2.609,2.174,1.65,3.095,3.136,2.545,3.333,2.571,2.667,2.704,2.769,2.308,2.667,3.333,3,2.852,2.75`,
  },
};
