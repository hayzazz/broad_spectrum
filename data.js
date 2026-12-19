/* ============================================================
   BROAD SPECTRUM - EDITABLE GAME DATA
   Edit freely; game.js and index.html don't need to change.

   CONFIG  : rounds / draft sizes
   RANKS   : end-of-game titles by points (0 = no efficacy, 1 = effective, 2 = ideal route)
   DRUGS   : antibiotic cards. One card = one drug + one route.
             {id, name, route:'IV'|'PO', color, broad?, art?}
             broad:true = broad/late-game drug. CONFIG.minBroadInOffer of the offered cards come from these (the rest from non-broad).
             short = optional short label for the card.
             art = optional custom SVG string (replaces the auto-drawn pill/IV bag).
   BUGS    : bacteria. {id, name, tier(1-5 = round: 1 easy, 2 mild, 3 moderate, 4 hard, 5 very hard), site, organ (key of ORGANS), flags[], color,
             shape:'coccus'|'rod'|'cluster'|'chain'|'diplo', note?, art?, works:{}}
             pt      : optional patient factors on a bug: {renal: eGFR number, meds: ['warfarin', ...]}.
             RENAL and MEDS (below) downgrade or ban drugs for those patients.
   works maps a DRUG id to:
               I = effective AND ideal route  (2 points + bonus card)
               K = effective, route not ideal (1 point)
               (not listed) = no efficacy / resistant (0 points, game continues)
   ============================================================ */
const I = 'ideal', K = 'ok';

const CONFIG = { rounds: 5, offered: 8, keep: 5, minBroadInOffer: 5 };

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
  { id:'pip-tazo-iv',   name:'Piperacillin-tazobactam', route:'IV', color:'#f08a24', broad:true, short:'Pip-tazo' },
  { id:'ceftriaxone-iv',name:'Ceftriaxone',             route:'IV', color:'#3d8bd9', broad:true },
  { id:'cefazolin-iv',  name:'Cefazolin',               route:'IV', color:'#6fb1e8' },
  { id:'cefalexin-po',  name:'Cefalexin',               route:'PO', color:'#3d8bd9' },
  { id:'cefepime-iv',   name:'Cefepime',                route:'IV', color:'#2f6fb5', broad:true },
  { id:'meropenem-iv',  name:'Meropenem',               route:'IV', color:'#8e5bd1', broad:true },
  { id:'ertapenem-iv',  name:'Ertapenem',               route:'IV', color:'#a88be0', broad:true },
  { id:'vancomycin-iv', name:'Vancomycin',              route:'IV', color:'#3aa66b', broad:true },
  { id:'vancomycin-po', name:'Vancomycin',              route:'PO', color:'#3aa66b' },
  { id:'metronidazole-po',name:'Metronidazole',         route:'PO', color:'#d6a400' },
  { id:'metronidazole-iv',name:'Metronidazole',         route:'IV', color:'#d6a400' },
  { id:'ciprofloxacin-po',name:'Ciprofloxacin',         route:'PO', color:'#d9487a', broad:true },
  { id:'gentamicin-iv', name:'Gentamicin',              route:'IV', color:'#16a39a', broad:true },
  { id:'amoxicillin-po',name:'Amoxicillin',             route:'PO', color:'#f08a24' },
  { id:'amox-clav-po',  name:'Amoxicillin-clavulanate', route:'PO', color:'#f2a65a', short:'Amox-clav' },
  { id:'ampicillin-iv', name:'Ampicillin',              route:'IV', color:'#f08a24' },
  { id:'benzylpenicillin-iv',name:'Benzylpenicillin',   route:'IV', color:'#e4572e' },
  { id:'flucloxacillin-iv',name:'Flucloxacillin',       route:'IV', color:'#e4572e' },
  { id:'doxycycline-po',name:'Doxycycline',             route:'PO', color:'#b5a300' },
  { id:'nitrofurantoin-po',name:'Nitrofurantoin',       route:'PO', color:'#e0b400' },
  { id:'tmp-smx-po',    name:'Trimethoprim-sulfamethoxazole', route:'PO', color:'#c46bb0', short:'TMP-SMX' },
  { id:'linezolid-po',  name:'Linezolid',               route:'PO', color:'#2e9e4f', broad:true },
  { id:'azithromycin-po',name:'Azithromycin',           route:'PO', color:'#5ec2c2' },
  { id:'daptomycin-iv', name:'Daptomycin',              route:'IV', color:'#2e9e4f', broad:true },
  { id:'fidaxomicin-po',name:'Fidaxomicin',             route:'PO', color:'#7a8f3a' },
  { id:'ceftaz-avi-iv', name:'Ceftazidime-avibactam',   route:'IV', color:'#1f5fa8', broad:true, short:'Ceftaz-avibactam' },
  { id:'colistin-iv',   name:'Colistin',                route:'IV', color:'#7b2d3b', broad:true },
  { id:'tigecycline-iv',name:'Tigecycline',             route:'IV', color:'#8a9a2b', broad:true },
  { id:'ceftolozane-iv',  name:'Ceftolozane-tazobactam',  short:'Ceftolozane-tazo', route:'IV', color:'#1f7fa8', broad:true },
  { id:'cefiderocol-iv',  name:'Cefiderocol',             route:'IV', color:'#c2410c', broad:true },
];


/* ORGANS: site graphics shown beside the bacterium (each is its own small SVG, viewBox 0 0 100 100).
   Give a bug  organ:'name'  to pick one. Add new ones here, or give a bug its own organArt:'<svg>..</svg>'. */
const _o = 'stroke="#12263a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const ORGANS = {
  brain: `<svg viewBox="0 0 100 100"><path d="M50 22C42 10 22 14 22 30C10 34 12 52 22 56C20 70 36 80 50 72C64 80 80 70 78 56C88 52 90 34 78 30C78 14 58 10 50 22Z" fill="#f4a9bd" ${_o}/><path d="M50 24V72M30 36q8 4 4 12M70 36q-8 4-4 12M34 62q8-6 14 0M66 62q-8-6-14 0" fill="none" ${_o}/></svg>`,
  bladder: `<svg viewBox="0 0 100 100"><path d="M36 8q4 12 10 16M64 8q-4 12-10 16" fill="none" ${_o}/><path d="M50 22C40 22 32 34 28 46C22 62 30 82 50 82C70 82 78 62 72 46C68 34 60 22 50 22Z" fill="#f6c76b" ${_o}/><path d="M50 82V94" fill="none" stroke="#12263a" stroke-width="7" stroke-linecap="round"/></svg>`,
  kidney: `<svg viewBox="0 0 100 100"><path d="M62 12C38 6 20 26 24 50C28 76 50 92 66 84C74 80 66 68 60 62C54 56 56 46 62 40C70 34 76 18 62 12Z" fill="#d9776b" ${_o}/><path d="M66 50h24" fill="none" ${_o}/></svg>`,
  throat: `<svg viewBox="0 0 100 100"><path d="M14 30Q50 4 86 30V62Q50 94 14 62Z" fill="#f28b9b" ${_o}/><ellipse cx="50" cy="50" rx="5" ry="12" fill="#d9576b" ${_o}/><circle cx="29" cy="54" r="9" fill="#e4572e" ${_o}/><circle cx="71" cy="54" r="9" fill="#e4572e" ${_o}/></svg>`,
  skin: `<svg viewBox="0 0 100 100"><rect x="8" y="24" width="84" height="16" fill="#f1c27d" ${_o}/><rect x="8" y="40" width="84" height="22" fill="#f4a6a0" ${_o}/><rect x="8" y="62" width="84" height="18" fill="#ffe08a" ${_o}/><circle cx="50" cy="32" r="11" fill="#e4572e" ${_o}/><path d="M50 40v28" fill="none" ${_o}/></svg>`,
  lungs: `<svg viewBox="0 0 100 100"><path d="M44 28C28 26 14 48 16 74C18 86 38 86 44 70Z" fill="#f29aa8" ${_o}/><path d="M56 28C72 26 86 48 84 74C82 86 62 86 56 70Z" fill="#f29aa8" ${_o}/><path d="M46 8h8v26l-14 12M54 34l14 12" fill="none" ${_o}/></svg>`,
  blood: `<svg viewBox="0 0 100 100"><rect x="4" y="28" width="92" height="44" rx="22" fill="#e57373" ${_o}/><ellipse cx="28" cy="50" rx="11" ry="8" fill="#b71c1c" ${_o}/><ellipse cx="56" cy="44" rx="11" ry="8" fill="#b71c1c" ${_o}/><ellipse cx="76" cy="58" rx="9" ry="7" fill="#b71c1c" ${_o}/></svg>`,
  abdomen: `<svg viewBox="0 0 100 100"><path d="M18 28H76Q88 28 88 40Q88 52 76 52H26Q12 52 12 64Q12 76 26 76H80" fill="none" stroke="#12263a" stroke-width="18" stroke-linecap="round"/><path d="M18 28H76Q88 28 88 40Q88 52 76 52H26Q12 52 12 64Q12 76 26 76H80" fill="none" stroke="#f2a28c" stroke-width="10" stroke-linecap="round"/><circle cx="52" cy="52" r="11" fill="#d8e36a" ${_o}/></svg>`,
  colon: `<svg viewBox="0 0 100 100"><path d="M22 86V22H78V68H50" fill="none" stroke="#12263a" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 86V22H78V68H50" fill="none" stroke="#c9a27a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  heart: `<svg viewBox="0 0 100 100"><path d="M50 88C14 62 6 40 20 24C32 12 46 18 50 32C54 18 68 12 80 24C94 40 86 62 50 88Z" fill="#e4572e" ${_o}/><path d="M30 30q-8 6-6 16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
  bone: `<svg viewBox="0 0 100 100"><g transform="rotate(40 50 50)"><rect x="38" y="14" width="24" height="72" rx="10" fill="#f3ead2" ${_o}/><circle cx="36" cy="16" r="10" fill="#f3ead2" ${_o}/><circle cx="64" cy="16" r="10" fill="#f3ead2" ${_o}/><circle cx="36" cy="84" r="10" fill="#f3ead2" ${_o}/><circle cx="64" cy="84" r="10" fill="#f3ead2" ${_o}/></g></svg>`,
};

/* Kidney function: for a bug with pt.renal, these drugs are changed. lvl 'avoid' = unsafe: an effective drug scores 0.5 pts (ineffective stays 0); 'caution' = ideal becomes okay. */
const RENAL = {
  'gentamicin-iv':   {lvl:'avoid',   why:'Nephrotoxic. Avoid with a low eGFR.'},
  'colistin-iv':     {lvl:'avoid',   why:'Nephrotoxic. Avoid with a low eGFR.'},
  'nitrofurantoin-po':{lvl:'avoid',  why:'Does not reach the urine well when eGFR is low.'},
  'vancomycin-iv':   {lvl:'caution', why:'Nephrotoxic. A kidney-safer drug is preferred.'},
  'tmp-smx-po':      {lvl:'caution', why:'Raises potassium and creatinine with a low eGFR.'},
  'cefepime-iv':     {lvl:'caution', why:'Neurotoxicity risk when eGFR is low.'},
};
/* Interacting medicines: label shown on the patient chart, ix = drug id -> rule (same lvl meanings). */
const MEDS = {
  warfarin:{label:'warfarin', ix:{
    'tmp-smx-po':{lvl:'avoid', why:'TMP-SMX sharply raises INR on warfarin.'},
    'metronidazole-po':{lvl:'avoid', why:'Metronidazole raises INR on warfarin.'},
    'metronidazole-iv':{lvl:'avoid', why:'Metronidazole raises INR on warfarin.'},
    'ciprofloxacin-po':{lvl:'caution', why:'Ciprofloxacin raises INR on warfarin.'} }},
  valproate:{label:'valproate', ix:{
    'meropenem-iv':{lvl:'avoid', why:'Carbapenems crash valproate levels and can trigger seizures.'},
    'ertapenem-iv':{lvl:'avoid', why:'Carbapenems crash valproate levels and can trigger seizures.'} }},
  ssri:{label:'sertraline', ix:{
    'linezolid-po':{lvl:'avoid', why:'Linezolid plus an SSRI risks serotonin syndrome.'} }},
};

const BUGS = [
  /* ---------- Round 1: common, community, susceptible ---------- */
  { id:'ecoli-cystitis', organ:'bladder', name:'Escherichia coli', tier:1, site:'Cystitis', flags:[], color:'#f4a6b8', shape:'rod',
    works:{'nitrofurantoin-po':I,'tmp-smx-po':I,'cefalexin-po':I,'amoxicillin-po':I, 'ampicillin-iv':K, 'amox-clav-po':K,'ciprofloxacin-po':K,'ceftriaxone-iv':K,'gentamicin-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'cefepime-iv':K,'ertapenem-iv':K} },
  { id:'gas-pharyngitis', organ:'throat', name:'Streptococcus pyogenes', tier:1, site:'Pharyngitis', flags:[], color:'#f7c948', shape:'chain',
    works:{'amoxicillin-po':I,'cefalexin-po':I,'benzylpenicillin-iv':K,'ceftriaxone-iv':K,'amox-clav-po':K,'ampicillin-iv':K, 'flucloxacillin-iv':K,'cefazolin-iv':K,'vancomycin-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'ertapenem-iv':K,'cefepime-iv':K} },
  { id:'mssa-cellulitis', organ:'skin', name:'Staphylococcus aureus', tier:1, site:'Cellulitis', flags:['MSSA'], color:'#f2c14e', shape:'cluster',
    works:{'cefalexin-po':I,'doxycycline-po':I,'tmp-smx-po':I,'flucloxacillin-iv':K,'cefazolin-iv':K,'vancomycin-iv':K,'linezolid-po':K,'amox-clav-po':K} },
  { id:'hflu-cap', organ:'lungs', name:'Haemophilus influenzae', tier:1, site:'Pneumonia', flags:['beta-lactamase +'], color:'#8fd0c3', shape:'coccus',
    works:{'amox-clav-po':I,'doxycycline-po':I,'ceftriaxone-iv':K,'azithromycin-po':K,'cefepime-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'ertapenem-iv':K,'tmp-smx-po':K,'ciprofloxacin-po':K} },

  { id:'mycoplasma-cap', organ:'lungs', name:'Mycoplasma pneumoniae', tier:1, site:'Atypical pneumonia', flags:['no cell wall'], color:'#c3b1e1', shape:'coccus',
    works:{'doxycycline-po':I,'azithromycin-po':I} },
  { id:'pasteurella-bite', organ:'skin', name:'Pasteurella multocida', tier:1, site:'Cat bite cellulitis', flags:['zoonosis'], color:'#f0a8d0', shape:'rod',
    works:{'amoxicillin-po':I,'amox-clav-po':I,'benzylpenicillin-iv':K,'ampicillin-iv':K,'doxycycline-po':K,'ceftriaxone-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'ertapenem-iv':K} },
  { id:'campylobacter', organ:'colon', name:'Campylobacter jejuni', tier:1, site:'Severe gastroenteritis', flags:[], color:'#9fd3a0', shape:'rod',
    works:{'azithromycin-po':I,'ciprofloxacin-po':K} },
  { id:'chlamydia-urethritis', organ:'bladder', name:'Chlamydia trachomatis', tier:1, site:'Urethritis', flags:['intracellular'], color:'#ffb98a', shape:'coccus',
    works:{'doxycycline-po':I,'azithromycin-po':I} },

  /* ---------- Round 2: invasive or anaerobic ---------- */
  { id:'pneumo-bacteraemia', organ:'lungs', name:'Streptococcus pneumoniae', tier:2, site:'Bacteraemic pneumonia', flags:[], color:'#b9a3e8', shape:'diplo',
    works:{'benzylpenicillin-iv':I,'ceftriaxone-iv':I,'ampicillin-iv':K,'amoxicillin-po':K,'vancomycin-iv':K,'meropenem-iv':K,'ertapenem-iv':K,'cefepime-iv':K,'pip-tazo-iv':K,'linezolid-po':K} },
  { id:'kleb-pyelo', organ:'kidney', name:'Klebsiella pneumoniae', tier:2, site:'Pyelonephritis', flags:[], color:'#7fc8f8', shape:'rod',
    works:{'ceftriaxone-iv':I,'ciprofloxacin-po':I,'gentamicin-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'cefepime-iv':K,'ertapenem-iv':K,'tmp-smx-po':K} },
  { id:'efaecalis-uti', organ:'bladder', name:'Enterococcus faecalis', tier:2, site:'Urinary tract', flags:[], color:'#e59866', shape:'diplo',
    works:{'amoxicillin-po':I,'nitrofurantoin-po':I,'ampicillin-iv':K,'vancomycin-iv':K,'linezolid-po':K,'pip-tazo-iv':K}, pt:{renal:32} },
  { id:'bfrag-abscess', organ:'abdomen', name:'Bacteroides fragilis', tier:2, site:'Intra-abdominal abscess', flags:['anaerobe'], color:'#9aa5b1', shape:'rod',
    works:{'metronidazole-po':I,'pip-tazo-iv':I,'metronidazole-iv':K,'amox-clav-po':K,'meropenem-iv':K,'ertapenem-iv':K,'tigecycline-iv':K} },

  { id:'nmen-meningitis', organ:'brain', name:'Neisseria meningitidis', tier:2, site:'Meningitis', flags:['invasive'], color:'#e6a6e0', shape:'diplo',
    works:{'ceftriaxone-iv':I,'benzylpenicillin-iv':I,'meropenem-iv':K,'cefepime-iv':K,'pip-tazo-iv':K,'ciprofloxacin-po':K} },
  { id:'leptospira', organ:'kidney', name:'Leptospira interrogans', tier:2, site:'Leptospirosis (Weil disease)', flags:['zoonosis','rat urine'], color:'#a8d8b9', shape:'rod',
    works:{'benzylpenicillin-iv':I,'doxycycline-po':I,'ceftriaxone-iv':K,'ampicillin-iv':K,'amoxicillin-po':K,'azithromycin-po':K} },
  { id:'legionella-pneumonia', organ:'lungs', name:'Legionella pneumophila', tier:2, site:'Severe atypical pneumonia', flags:['atypical','intracellular'], color:'#8fb8e8', shape:'rod',
    works:{'azithromycin-po':I,'ciprofloxacin-po':I,'doxycycline-po':K} },
  { id:'psittacosis', organ:'lungs', name:'Chlamydia psittaci', tier:2, site:'Psittacosis pneumonia', flags:['zoonosis','bird contact'], color:'#7fe0c8', shape:'coccus',
    works:{'doxycycline-po':I,'azithromycin-po':K} },

  /* ---------- Round 3: resistant, severe, or unusual site ---------- */
  { id:'mrsa-bacteraemia', organ:'blood', name:'Staphylococcus aureus', tier:3, site:'Bacteraemia', flags:['MRSA'], color:'#e8b923', shape:'cluster',
    works:{'vancomycin-iv':I,'daptomycin-iv':I,'linezolid-po':K}, pt:{renal:28} },
  { id:'pseud-hap', organ:'lungs', name:'Pseudomonas aeruginosa', tier:3, site:'Hospital-acquired pneumonia', flags:['non-fermenter'], color:'#6fd08c', shape:'rod',
    works:{'pip-tazo-iv':I,'cefepime-iv':I,'meropenem-iv':K,'ceftaz-avi-iv':K,'ceftolozane-iv':K,'cefiderocol-iv':K,'ciprofloxacin-po':K,'gentamicin-iv':K}, pt:{renal:25} },
  { id:'cdiff-colitis', organ:'colon', name:'Clostridioides difficile', tier:3, site:'Severe colitis', flags:['toxin +','spore-former'], color:'#c9a27a', shape:'rod',
    works:{'vancomycin-po':I,'fidaxomicin-po':I,'metronidazole-po':K}, pt:{meds:['warfarin']} },
  { id:'listeria-meningitis', organ:'brain', name:'Listeria monocytogenes', tier:3, site:'Meningitis', flags:['intracellular'], color:'#d98cc3', shape:'rod',
    works:{'ampicillin-iv':I,'benzylpenicillin-iv':I,'meropenem-iv':K,'tmp-smx-po':K} },

  { id:'brucella-spine', organ:'bone', name:'Brucella melitensis', tier:3, site:'Spinal infection', flags:['zoonosis','raw cheese'], color:'#d9b38c', shape:'coccus',
    works:{'doxycycline-po':I,'gentamicin-iv':K,'tmp-smx-po':K,'ciprofloxacin-po':K} },
  { id:'coxiella-endocarditis', organ:'heart', name:'Coxiella burnetii', tier:3, site:'Q fever endocarditis', flags:['zoonosis','intracellular'], color:'#e8a0a0', shape:'rod',
    works:{'doxycycline-po':I,'ciprofloxacin-po':K} },
  { id:'nocardia-brain', organ:'brain', name:'Nocardia farcinica', tier:3, site:'Brain abscess', flags:['filamentous','immunosuppressed'], color:'#c9c27a', shape:'rod',
    works:{'tmp-smx-po':I,'meropenem-iv':I,'linezolid-po':K,'ceftriaxone-iv':K}, pt:{renal:30} },
  { id:'vibrio-wound', organ:'skin', name:'Vibrio vulnificus', tier:3, site:'Necrotising wound infection', flags:['seawater','liver disease'], color:'#6fc3d9', shape:'rod',
    works:{'ceftriaxone-iv':I,'doxycycline-po':I,'ciprofloxacin-po':K,'meropenem-iv':K,'cefepime-iv':K,'pip-tazo-iv':K,'tmp-smx-po':K} },

  /* ---------- Round 4: multidrug-resistant ---------- */
  { id:'esbl-ecoli', organ:'blood', name:'Escherichia coli', tier:4, site:'Bacteraemia', flags:['ESBL'], color:'#ff7f9e', shape:'rod',
    works:{'meropenem-iv':I,'ertapenem-iv':I,'ceftaz-avi-iv':K,'cefiderocol-iv':K,'gentamicin-iv':K}, pt:{renal:24} },
  { id:'vre-faecium', organ:'blood', name:'Enterococcus faecium', tier:4, site:'Bacteraemia', flags:['VRE'], color:'#d9774f', shape:'diplo',
    works:{'daptomycin-iv':I,'linezolid-po':K,'tigecycline-iv':K}, pt:{meds:['ssri']} },
  { id:'steno-hap', organ:'lungs', name:'Stenotrophomonas maltophilia', tier:4, site:'Hospital-acquired pneumonia', flags:['carbapenem-intrinsic R'], color:'#a0d468', shape:'rod',
    works:{'tmp-smx-po':I,'cefiderocol-iv':I,'ciprofloxacin-po':K,'doxycycline-po':K}, pt:{renal:29} },
  { id:'ecloacae-bact', organ:'blood', name:'Enterobacter cloacae', tier:4, site:'Bacteraemia', flags:['AmpC'], color:'#58c7d6', shape:'rod',
    works:{'cefepime-iv':I,'meropenem-iv':I,'ertapenem-iv':I,'ceftaz-avi-iv':K,'cefiderocol-iv':K,'gentamicin-iv':K,'ciprofloxacin-po':K,'tmp-smx-po':K}, pt:{meds:['valproate']} },

  { id:'typhoid-xdr', organ:'abdomen', name:'Salmonella Typhi', tier:4, site:'Enteric fever', flags:['XDR','travel'], color:'#f0b27a', shape:'rod',
    works:{'azithromycin-po':I,'meropenem-iv':I,'tigecycline-iv':K} },
  { id:'mrsa-necrotising', organ:'lungs', name:'Staphylococcus aureus', tier:4, site:'Necrotising pneumonia', flags:['MRSA','PVL toxin'], color:'#e8c547', shape:'cluster',
    works:{'linezolid-po':I,'vancomycin-iv':I,'tmp-smx-po':K}, pt:{renal:27} },
  { id:'vre-uti', organ:'bladder', name:'Enterococcus faecium', tier:4, site:'Urinary tract', flags:['VRE'], color:'#d98f6a', shape:'diplo',
    works:{'nitrofurantoin-po':I,'linezolid-po':I,'daptomycin-iv':K,'tigecycline-iv':K} },

  /* ---------- Round 5: extensively resistant or rare ---------- */
  { id:'kpc-kleb', organ:'blood', name:'Klebsiella pneumoniae', tier:5, site:'Bacteraemia', flags:['CRE','KPC'], color:'#4aa3ff', shape:'rod',
    works:{'ceftaz-avi-iv':I,'cefiderocol-iv':I,'colistin-iv':K,'gentamicin-iv':K,'tigecycline-iv':K}, pt:{renal:20} },
  { id:'acinetobacter-vap', organ:'lungs', name:'Acinetobacter baumannii', tier:5, site:'Ventilator-associated pneumonia', flags:['MDR','carbapenem-R'], color:'#b04fd8', shape:'coccus',
    works:{'colistin-iv':I,'cefiderocol-iv':I,'tigecycline-iv':K}, pt:{renal:22} },
  { id:'bpseudomallei', organ:'blood', name:'Burkholderia pseudomallei', tier:5, site:'Melioidosis sepsis', flags:['rare','intrinsically resistant'], color:'#e0645c', shape:'rod',
    works:{'meropenem-iv':I,'ceftaz-avi-iv':I,'tmp-smx-po':K,'doxycycline-po':K,'cefiderocol-iv':K}, pt:{renal:30, meds:['warfarin','valproate']} },
  { id:'xdr-pseud', organ:'blood', name:'Pseudomonas aeruginosa', tier:5, site:'Bacteraemia', flags:['XDR'], color:'#2fbf71', shape:'rod',
    works:{'ceftaz-avi-iv':I,'ceftolozane-iv':I,'cefiderocol-iv':K,'colistin-iv':K,'gentamicin-iv':K}, pt:{renal:26} },

  /* ---------- more Round 5 ---------- */
  { id:'anthrax', organ:'lungs', name:'Bacillus anthracis', tier:5, site:'Inhalational anthrax', flags:['spore-former','bioterror agent'], color:'#8a8f9c', shape:'rod',
    works:{'ciprofloxacin-po':I,'doxycycline-po':I,'meropenem-iv':K,'vancomycin-iv':K,'linezolid-po':K,'benzylpenicillin-iv':K}, pt:{renal:28, meds:['warfarin']} },
  { id:'plague', organ:'lungs', name:'Yersinia pestis', tier:5, site:'Pneumonic plague', flags:['zoonosis','flea-borne'], color:'#b86b6b', shape:'rod',
    works:{'gentamicin-iv':I,'doxycycline-po':I,'ciprofloxacin-po':K}, pt:{renal:23} },
  { id:'tularaemia', organ:'lungs', name:'Francisella tularensis', tier:5, site:'Tularaemia pneumonia', flags:['zoonosis','rabbit hunter'], color:'#d4a5c9', shape:'coccus',
    works:{'gentamicin-iv':I,'ciprofloxacin-po':I,'doxycycline-po':K} },
  { id:'ndm-kleb', organ:'blood', name:'Klebsiella pneumoniae', tier:5, site:'Bacteraemia', flags:['CRE','NDM'], color:'#5aa0e8', shape:'rod',
    works:{'cefiderocol-iv':I,'colistin-iv':K,'tigecycline-iv':K,'gentamicin-iv':K}, pt:{renal:21} },
  /* ---------- more variety ---------- */
  { id:'moraxella-copd', organ:'lungs', name:'Moraxella catarrhalis', tier:1, site:'COPD exacerbation', flags:['beta-lactamase +'], color:'#b7d7a8', shape:'diplo',
    works:{'amox-clav-po':I,'doxycycline-po':I,'azithromycin-po':K,'tmp-smx-po':K,'ceftriaxone-iv':K,'cefepime-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'ertapenem-iv':K} },
  { id:'gonorrhoea', organ:'bladder', name:'Neisseria gonorrhoeae', tier:1, site:'Urethritis', flags:[], color:'#f2b5c8', shape:'diplo',
    works:{'ceftriaxone-iv':I,'azithromycin-po':K,'gentamicin-iv':K,'meropenem-iv':K} },
  { id:'lyme', organ:'skin', name:'Borrelia burgdorferi', tier:2, site:'Lyme disease', flags:['zoonosis','tick-borne'], color:'#b8c98a', shape:'rod',
    works:{'doxycycline-po':I,'amoxicillin-po':I,'ceftriaxone-iv':K} },
  { id:'bartonella', organ:'skin', name:'Bartonella henselae', tier:2, site:'Cat scratch disease', flags:['zoonosis','cat scratch'], color:'#e3b7a0', shape:'rod',
    works:{'azithromycin-po':I,'doxycycline-po':K,'gentamicin-iv':K,'ciprofloxacin-po':K} },
  { id:'capnocytophaga', organ:'blood', name:'Capnocytophaga canimorsus', tier:3, site:'Sepsis after dog bite', flags:['zoonosis','asplenia'], color:'#a9b8e8', shape:'rod',
    works:{'amox-clav-po':I,'ceftriaxone-iv':I,'benzylpenicillin-iv':K,'pip-tazo-iv':K,'meropenem-iv':K,'ertapenem-iv':K,'doxycycline-po':K} },
  { id:'strep-suis', organ:'brain', name:'Streptococcus suis', tier:3, site:'Meningitis', flags:['zoonosis','pig handler'], color:'#e8c4a0', shape:'chain',
    works:{'benzylpenicillin-iv':I,'ceftriaxone-iv':I,'amoxicillin-po':K,'meropenem-iv':K,'vancomycin-iv':K} },
  { id:'perfringens', organ:'skin', name:'Clostridium perfringens', tier:3, site:'Gas gangrene', flags:['anaerobe','toxin +'], color:'#c7a27a', shape:'rod',
    works:{'benzylpenicillin-iv':I,'pip-tazo-iv':I,'meropenem-iv':K,'ertapenem-iv':K,'metronidazole-iv':K,'vancomycin-iv':K} },
  { id:'serratia-line', organ:'blood', name:'Serratia marcescens', tier:4, site:'Central line bacteraemia', flags:['AmpC'], color:'#ef7a7a', shape:'rod',
    works:{'cefepime-iv':I,'meropenem-iv':I,'ertapenem-iv':K,'ciprofloxacin-po':K,'gentamicin-iv':K,'tmp-smx-po':K}, pt:{renal:31} },
  { id:'cons-valve', organ:'heart', name:'Staphylococcus epidermidis', tier:4, site:'Prosthetic valve endocarditis', flags:['methicillin-R','biofilm'], color:'#e8d27a', shape:'cluster',
    works:{'vancomycin-iv':I,'daptomycin-iv':I,'linezolid-po':K}, pt:{renal:33} },
  { id:'orientia', organ:'skin', name:'Orientia tsutsugamushi', tier:3, site:'Scrub typhus', flags:['zoonosis','mite-borne'], color:'#d6a0e0', shape:'coccus',
    works:{'doxycycline-po':I,'azithromycin-po':K} },
  { id:'elizabethkingia', organ:'brain', name:'Elizabethkingia meningoseptica', tier:5, site:'Meningitis', flags:['rare','carbapenem-intrinsic R'], color:'#9ad0c0', shape:'rod',
    works:{'tmp-smx-po':I,'ciprofloxacin-po':K,'tigecycline-iv':K} },
];

/* Anything sensitive to oral amoxicillin is also sensitive to IV ampicillin (effective, but IV is not the ideal route). */
BUGS.forEach(b => { if (b.works['amoxicillin-po'] && !b.works['ampicillin-iv']) b.works['ampicillin-iv'] = K; });

/* PERKS: rewards after a round. Effects are coded by id in game.js; edit names and text freely. */
const PERKS = [
  { id:'culture',   name:'Culture report', desc:'Next round: antibiotics that are not effective show in red.', hint:'red = not effective' },
  { id:'overstock', name:'Pharmacy overstock', desc:'Get 2 random antibiotic cards.' },
  { id:'idc',       name:'Infectious disease consult', desc:'Next round: optimal antibiotics show in green and effective ones in yellow.', hint:'green = optimal, yellow = effective' },
  { id:'renal',     name:'Renal consult', desc:'Next round: any renal impairment is ignored.', hint:'renal impairment ignored' },
  { id:'pharm',     name:'Pharmacy review', desc:'Next round: antibiotics with drug interactions are highlighted.', hint:'purple ! = interaction' },
  { id:'bread',     name:'Bread and butter', desc:'The next round is a Round 1 case.', hint:'Round 1 case' },
  { id:'award',     name:'Antimicrobial stewardship award', desc:'Get 1 bonus point.' },
  { id:'animal',    name:'Animal lover', desc:'The next round is a zoonosis case.', hint:'zoonosis case' },
  { id:'vitm',      name:'Vitamin M', desc:'Get 1 IV meropenem card.' },
  { id:'icu',       name:'ICU review', desc:'Next round: if your antibiotic is not effective, you still get 1 point.', hint:'not effective still scores 1 point' },
  { id:'pkpd',      name:'Ignore PK/PD', desc:'Next round: the site of infection is ignored, so any effective antibiotic counts as optimal.', hint:'site ignored: effective = optimal' },
];
