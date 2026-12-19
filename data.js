/* ============================================================
   BROAD SPECTRUM - EDITABLE GAME DATA
   Edit freely; game.js and index.html don't need to change.

   CONFIG  : rounds / draft sizes
   RANKS   : end-of-game titles by points (0 = no efficacy, 1 = effective, 2 = ideal route)
   DRUGS   : antibiotic cards. One card = one drug + one route.
             {id, name, route:'IV'|'PO', color, broad?, art?}
             broad:true = at least 2 are guaranteed in the opening offer.
             art = optional custom SVG string (replaces the auto-drawn pill/IV bag).
   BUGS    : bacteria. {id, name, tier(1-5 = round), site, flags[], color,
             shape:'coccus'|'rod'|'cluster'|'chain'|'diplo', note?, art?, works:{}}
             works maps a DRUG id to:
               I = effective AND ideal route  (2 points + bonus card)
               K = effective, route not ideal (1 point)
               (not listed) = no efficacy / resistant (0 points, game continues)
   ============================================================ */
const I = 'ideal', K = 'ok';

const CONFIG = { rounds: 5, offered: 10, keep: 7, minBroadInOffer: 2 };

/* Ranks by total points (10 is the maximum: 5 rounds x 2). Edit titles or thresholds here. */
const RANKS = [
  { min: 0,  title: 'Medical student' },
  { min: 2,  title: 'Intern' },
  { min: 4,  title: 'Medical registrar' },
  { min: 6,  title: 'Infectious diseases registrar' },
  { min: 8,  title: 'Infectious diseases specialist' },
  { min: 10, title: 'Health district antimicrobial stewardship lead' },
];

const DRUGS = [
  { id:'pip-tazo-iv',   name:'Piperacillin-tazobactam', route:'IV', color:'#f08a24', broad:true },
  { id:'ceftriaxone-iv',name:'Ceftriaxone',             route:'IV', color:'#3d8bd9', broad:true },
  { id:'cefazolin-iv',  name:'Cefazolin',               route:'IV', color:'#6fb1e8' },
  { id:'cefalexin-po',  name:'Cefalexin',               route:'PO', color:'#3d8bd9' },
  { id:'cefepime-iv',   name:'Cefepime',                route:'IV', color:'#2f6fb5', broad:true },
  { id:'meropenem-iv',  name:'Meropenem',               route:'IV', color:'#8e5bd1', broad:true },
  { id:'ertapenem-iv',  name:'Ertapenem',               route:'IV', color:'#a88be0' },
  { id:'vancomycin-iv', name:'Vancomycin',              route:'IV', color:'#3aa66b' },
  { id:'vancomycin-po', name:'Vancomycin',              route:'PO', color:'#3aa66b' },
  { id:'metronidazole-po',name:'Metronidazole',         route:'PO', color:'#d6a400' },
  { id:'metronidazole-iv',name:'Metronidazole',         route:'IV', color:'#d6a400' },
  { id:'ciprofloxacin-po',name:'Ciprofloxacin',         route:'PO', color:'#d9487a', broad:true },
  { id:'gentamicin-iv', name:'Gentamicin',              route:'IV', color:'#16a39a' },
  { id:'amoxicillin-po',name:'Amoxicillin',             route:'PO', color:'#f08a24' },
  { id:'amox-clav-po',  name:'Amoxicillin-clavulanate', route:'PO', color:'#f2a65a' },
  { id:'ampicillin-iv', name:'Ampicillin',              route:'IV', color:'#f08a24' },
  { id:'benzylpenicillin-iv',name:'Benzylpenicillin',   route:'IV', color:'#e4572e' },
  { id:'flucloxacillin-iv',name:'Flucloxacillin',       route:'IV', color:'#e4572e' },
  { id:'doxycycline-po',name:'Doxycycline',             route:'PO', color:'#b5a300' },
  { id:'nitrofurantoin-po',name:'Nitrofurantoin',       route:'PO', color:'#e0b400' },
  { id:'tmp-smx-po',    name:'Trimethoprim-sulfamethoxazole', route:'PO', color:'#c46bb0' },
  { id:'linezolid-po',  name:'Linezolid',               route:'PO', color:'#2e9e4f' },
  { id:'azithromycin-po',name:'Azithromycin',           route:'PO', color:'#5ec2c2' },
  { id:'daptomycin-iv', name:'Daptomycin',              route:'IV', color:'#2e9e4f' },
  { id:'fidaxomicin-po',name:'Fidaxomicin',             route:'PO', color:'#7a8f3a' },
  { id:'ceftaz-avi-iv', name:'Ceftazidime-avibactam',   route:'IV', color:'#1f5fa8' },
  { id:'colistin-iv',   name:'Colistin',                route:'IV', color:'#7b2d3b' },
  { id:'tigecycline-iv',name:'Tigecycline',             route:'IV', color:'#8a9a2b' },
];

const BUGS = [
  /* ---------- Round 1: common, community, susceptible ---------- */
  { id:'ecoli-cystitis', name:'Escherichia coli', tier:1, site:'Cystitis', flags:[], color:'#f4a6b8', shape:'rod',
    works:{'nitrofurantoin-po':I,'tmp-smx-po':I,'cefalexin-po':I,'amox-clav-po':K,'ciprofloxacin-po':K,'ceftriaxone-iv':K,'gentamicin-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'cefepime-iv':K,'ertapenem-iv':K} },
  { id:'gas-pharyngitis', name:'Streptococcus pyogenes', tier:1, site:'Pharyngitis', flags:[], color:'#f7c948', shape:'chain',
    works:{'amoxicillin-po':I,'cefalexin-po':I,'benzylpenicillin-iv':K,'ceftriaxone-iv':K,'amox-clav-po':K,'flucloxacillin-iv':K,'cefazolin-iv':K,'vancomycin-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'ertapenem-iv':K,'cefepime-iv':K} },
  { id:'mssa-cellulitis', name:'Staphylococcus aureus', tier:1, site:'Cellulitis', flags:['MSSA'], color:'#f2c14e', shape:'cluster',
    works:{'cefalexin-po':I,'doxycycline-po':I,'tmp-smx-po':I,'flucloxacillin-iv':K,'cefazolin-iv':K,'vancomycin-iv':K,'linezolid-po':K,'amox-clav-po':K} },
  { id:'hflu-cap', name:'Haemophilus influenzae', tier:1, site:'Pneumonia', flags:['beta-lactamase +'], color:'#8fd0c3', shape:'coccus',
    works:{'amox-clav-po':I,'doxycycline-po':I,'ceftriaxone-iv':K,'azithromycin-po':K,'cefepime-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'ertapenem-iv':K,'tmp-smx-po':K,'ciprofloxacin-po':K} },

  /* ---------- Round 2: invasive or anaerobic ---------- */
  { id:'pneumo-bacteraemia', name:'Streptococcus pneumoniae', tier:2, site:'Bacteraemic pneumonia', flags:[], color:'#b9a3e8', shape:'diplo',
    works:{'benzylpenicillin-iv':I,'ceftriaxone-iv':I,'ampicillin-iv':K,'amoxicillin-po':K,'vancomycin-iv':K,'meropenem-iv':K,'ertapenem-iv':K,'cefepime-iv':K,'pip-tazo-iv':K,'linezolid-po':K} },
  { id:'kleb-pyelo', name:'Klebsiella pneumoniae', tier:2, site:'Pyelonephritis', flags:[], color:'#7fc8f8', shape:'rod',
    works:{'ceftriaxone-iv':I,'ciprofloxacin-po':I,'gentamicin-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'cefepime-iv':K,'ertapenem-iv':K,'tmp-smx-po':K} },
  { id:'efaecalis-uti', name:'Enterococcus faecalis', tier:2, site:'Urinary tract', flags:[], color:'#e59866', shape:'diplo',
    works:{'amoxicillin-po':I,'nitrofurantoin-po':I,'ampicillin-iv':K,'vancomycin-iv':K,'linezolid-po':K,'pip-tazo-iv':K} },
  { id:'bfrag-abscess', name:'Bacteroides fragilis', tier:2, site:'Intra-abdominal abscess', flags:['anaerobe'], color:'#9aa5b1', shape:'rod',
    works:{'metronidazole-po':I,'pip-tazo-iv':I,'metronidazole-iv':K,'amox-clav-po':K,'meropenem-iv':K,'ertapenem-iv':K,'tigecycline-iv':K} },

  /* ---------- Round 3: resistant, severe, or unusual site ---------- */
  { id:'mrsa-bacteraemia', name:'Staphylococcus aureus', tier:3, site:'Bacteraemia', flags:['MRSA'], color:'#e8b923', shape:'cluster',
    works:{'vancomycin-iv':I,'daptomycin-iv':I,'linezolid-po':K} },
  { id:'pseud-hap', name:'Pseudomonas aeruginosa', tier:3, site:'Hospital-acquired pneumonia', flags:['non-fermenter'], color:'#6fd08c', shape:'rod',
    works:{'pip-tazo-iv':I,'cefepime-iv':I,'meropenem-iv':K,'ceftaz-avi-iv':K,'ciprofloxacin-po':K,'gentamicin-iv':K} },
  { id:'cdiff-colitis', name:'Clostridioides difficile', tier:3, site:'Severe colitis', flags:['toxin +','spore-former'], color:'#c9a27a', shape:'rod',
    works:{'vancomycin-po':I,'fidaxomicin-po':I,'metronidazole-po':K} },
  { id:'listeria-meningitis', name:'Listeria monocytogenes', tier:3, site:'Meningitis', flags:['intracellular'], color:'#d98cc3', shape:'rod',
    works:{'ampicillin-iv':I,'benzylpenicillin-iv':I,'meropenem-iv':K,'tmp-smx-po':K} },

  /* ---------- Round 4: multidrug-resistant ---------- */
  { id:'esbl-ecoli', name:'Escherichia coli', tier:4, site:'Bacteraemia', flags:['ESBL'], color:'#ff7f9e', shape:'rod',
    works:{'meropenem-iv':I,'ertapenem-iv':I,'gentamicin-iv':K} },
  { id:'vre-faecium', name:'Enterococcus faecium', tier:4, site:'Bacteraemia', flags:['VRE'], color:'#d9774f', shape:'diplo',
    works:{'daptomycin-iv':I,'linezolid-po':K,'tigecycline-iv':K} },
  { id:'steno-hap', name:'Stenotrophomonas maltophilia', tier:4, site:'Hospital-acquired pneumonia', flags:['carbapenem-intrinsic R'], color:'#a0d468', shape:'rod',
    works:{'tmp-smx-po':I,'ciprofloxacin-po':K,'doxycycline-po':K} },
  { id:'ecloacae-bact', name:'Enterobacter cloacae', tier:4, site:'Bacteraemia', flags:['AmpC'], color:'#58c7d6', shape:'rod',
    works:{'cefepime-iv':I,'meropenem-iv':I,'ertapenem-iv':I,'gentamicin-iv':K,'ciprofloxacin-po':K,'tmp-smx-po':K} },

  /* ---------- Round 5: extensively resistant or rare ---------- */
  { id:'kpc-kleb', name:'Klebsiella pneumoniae', tier:5, site:'Bacteraemia', flags:['CRE','KPC'], color:'#4aa3ff', shape:'rod',
    works:{'ceftaz-avi-iv':I,'colistin-iv':K,'gentamicin-iv':K,'tigecycline-iv':K} },
  { id:'acinetobacter-vap', name:'Acinetobacter baumannii', tier:5, site:'Ventilator-associated pneumonia', flags:['MDR','carbapenem-R'], color:'#b04fd8', shape:'coccus',
    works:{'colistin-iv':I,'tigecycline-iv':K} },
  { id:'bpseudomallei', name:'Burkholderia pseudomallei', tier:5, site:'Melioidosis sepsis', flags:['rare','intrinsically resistant'], color:'#e0645c', shape:'rod',
    works:{'meropenem-iv':I,'tmp-smx-po':K,'doxycycline-po':K,'ceftaz-avi-iv':K} },
  { id:'xdr-pseud', name:'Pseudomonas aeruginosa', tier:5, site:'Bacteraemia', flags:['XDR'], color:'#2fbf71', shape:'rod',
    works:{'ceftaz-avi-iv':I,'colistin-iv':K,'gentamicin-iv':K} },
];
