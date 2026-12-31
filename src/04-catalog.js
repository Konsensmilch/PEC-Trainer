/* SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
   SPDX-License-Identifier: MIT */
/* Diagnostik-Katalog nach der Menüstruktur der bisherigen PowerPoint und der Preisliste „Klinische Fälle – Kosten“ (2016).
   Zeile: Einrückung · ID | Bezeichnung | Preis (~ = geschätzt; ohne ~ steht der Preis oder eine Sammelposition dafür in der Preisliste, z. B. „Serologie 10“) | Laborparameter | Normalbild
   Diese Liste ist nur die Vorlage: Jeder Fall speichert seine eigene Kopie. IDs werden nie umbenannt oder gelöscht.
   Stand 2 (App 1.1.0): neu gegliedert und ergänzt. Fälle mit der Gliederung aus Stand 1 (CAT1) werden beim Öffnen nur umsortiert. */
const CATALOG = `
g_basis|Anamnese und Untersuchung
 anamnese|Erweiterte Anamnese|5
 famanamnese|Familienanamnese|5
 ku|Körperliche Untersuchung|10
 gcs|GCS|5
 psych|Psychopathologischer Status|5~
 impf|Impfstatus|10
g_ekg|EKG und Kreislauf
 ekg|EKG (Rhythmusstreifen)|5||n_ekg
 ekg12|12-Kanal-EKG|10||n_ekg
 lzekg|Langzeit-EKG|10
 belekg|Belastungs-EKG|10
 abdm|24h-Blutdruckmessung|10
 kipptisch|Kipptischversuch|10~
 abi|Knöchel-Arm-Index|5~|abi
g_blut|Blut
 g_basislab|Basislabor
  serum|Serumchemie|10|na,k,ca,krea,hst,glu,got,gpt,ggt,bili,ldh,ck,crp
  bbk|Blutbild klein|10|leuk,ery,hb,hkt,mcv,mch,mchc,thr
  bbg|Blutbild groß|15|leuk,ery,hb,hkt,mcv,mch,thr,seg,stab,lym,mono,eos,baso|n_blut
  bsg|BSG|5|bsg1
  gerinnung|Blutgerinnung|5|quick,inr,ptt,fib
  ddimer|D-Dimere|10|ddim
  bga|BGA|10|ph,pco2,po2,hco3,be,so2,lak
  elektro|Elektrolyte|10|na,k,cl,ca,caion,mg,phos
  bgr|Blutgruppe|5
 g_organ|Organe und Stoffwechsel
  leber|Leberwerte|10|got,gpt,ggt,ap,bili,bilid,che
  pankreas|Pankreaswerte|5|lip,amy
  herz|Herzenzyme|10|tnt,ck,ckmb,myo,ldh,bnp
  niere|Nierenwerte|5|krea,hst,gfr,hs
  hba1c|HbA1c|5|a1c
  ogtt|Glukosetoleranztest (oGTT)|10|ogtt0,ogtt2
  lipide|Lipide|5|chol,ldl,hdl,tg
  eisen|Eisen-/Kupferstoffwechsel|10|fe,ferr,transf,tsat,cu,coer
  vitamine|Vitamine|10|vitd,b12,fols
  spuren|Spurenelemente|10~|zink,selen
  ammon|Ammoniak|5~|nh3
  porph|Porphyrine|10~
 g_eiweiss|Eiweiße und Abwehr
  proteine|Proteine|10|tp,alb,crp,pct
  elpho|Serumelektrophorese|10~|e_alb,e_a1,e_a2,e_b,e_g
  immunfix|Immunfixation, freie Leichtketten|10~|immfix,kappa,lambda,flcq
  immunglob|Immunglobuline|10|igg,iga,igm,ige
  komplement|Komplement (C3, C4)|10|c3,c4
  facs|Immunphänotypisierung|15~
  hla|HLA-Typisierung|10
 g_haem|Hämatologie
  thrombo|Thrombophilie|15|protc,prots,at3,fvl,ptmut,lupus
  haemolyse|Hämolyseparameter|10~|hapto,reti,coombs
  hbel|Hämoglobin-Elektrophorese|10~|hba1,hba2,hbf
  eryenz|Erythrozytenenzyme|10~|g6pd,pk
 g_tox|Toxikologie
  tox_n|Normale Toxikologie|15
  tox_e|Erweiterte Toxikologie|15
  tox_m|Medikamentenspiegel|15~
  tox_metall|Schwermetalle|15
  tox_co|CO-Hb und Met-Hb|5~|cohb,methb
g_horm|Hormone und Tumormarker
 g_hormone|Hormone
  h_hypo|Hypophysenhormone|10|tsh,acth,prl,lh,fsh
  h_sd|Schilddrüsen- und Nebenschilddrüsenhormone|10|tsh,ft3,ft4,pth
  h_pankreas|Pankreashormone|10|insulin,cpep
  h_sex|Sexualhormone|10|testo,oestr,prog
  h_nn|Nebennierenhormone|10|cort,aldo,renin,dheas,metan
  h_sonst|Sonstige Hormone|10|gastrin,igf1,epo
 g_hormtest|Hormon-Funktionstests
  ft_dexa|Dexamethason-Hemmtest|10~|dexa
  ft_acth|ACTH-Kurztest|10~|synac
  ft_gh|Glukosesuppressionstest|10~|gh
  ft_durst|Durstversuch|10~
  ft_fasten|72-Stunden-Fastentest|15~
 g_tumor|Tumormarker
  tm_afp|Alpha-1-Fetoprotein|10|afp
  tm_ca|CA 125, CA 15-3, CA 19-9|10|ca125,ca153,ca199
  tm_calc|Calcitonin|10|calcit
  tm_cea|CEA|10|cea
  tm_cga|Chromogranin A|10|cga
  tm_cyfra|CYFRA 21-1|10|cyfra
  tm_hcg|HCG|10|hcg
  tm_b2m|Beta-2-Mikroglobulin|10|b2m
  tm_nse|Neuronenspezifische Enolase|10|nse
  tm_nmp|NMP-22|10
  tm_phos|Phosphatase|10|pap
  tm_psa|PSA|10|psa
  tm_s100|S100|10|s100
  tm_scc|SCC|10|scc
  tm_tk|Thymidinkinase|10
  tm_tg|Thyreoglobulin|10|thg
  tm_sonst|Sonstige Marker|10
g_immun|Autoantikörper
 ak_ana|Antinukleäre AK (ANA)|10|ak_ana
 ak_dns|Doppelstrang-DNS-AK|10|ak_dns
 ak_ena|ENA-Profil (Sm, SS-A, SS-B, Scl-70, Jo-1)|10|ena
 ak_canca|Anti-Neutrophilen-zytoplasmatische AK (c-ANCA)|10|ak_canca
 ak_panca|Anti-Neutrophilen-perinukleäre AK (p-ANCA)|10|ak_panca
 ak_gbm|Anti-GBM-AK|10|gbm
 ak_apl|Antiphospholipid-AK|10|ak_apl
 ak_rf|Rheumafaktor|10|ak_rf,ak_ccp
 ak_ama|Antimitochondriale AK (AMA)|10|ak_ama
 ak_lebr|LKM-, SLA-, Aktin-AK|10|lkm
 ak_zoe|Transglutaminase-AK|10|ttg
 ak_pca|Parietalzell-AK|10|ak_pca
 ak_sd|Schilddrüsen-AK|10|ak_tpo,ak_tg,ak_trak
 ak_dm|Diabetes-AK|10|ak_gad,ak_ia2
 ak_achr|Acetylcholin-Rezeptor-AK|10|ak_achr
 ak_aqp|Aquaporin-4-, MOG-AK|10|aqp4,mog
 ak_neu|Antineuronale AK|10|neuak
 ak_haut|Pemphigus-, Pemphigoid-AK|10|hautak
 ak_ger|Gerinnungsfaktor-AK|10
 ak_sonst|Sonstige AK|10
g_infekt|Infektionen
 g_sero|Serologie: Bakterien
  s_borr|Borreliose|10
  s_lues|Lues|10
  s_camp|Campylobacter, Yersinien, Salmonellen|10
  s_chlam|Chlamydien, Mykoplasmen, Legionellen|10
  s_rick|Rickettsiose, Tularämie, (Para-)Typhus|10
  s_pert|Pertussis, Diphtherie, Tetanus, H. pylori|10
  s_strep|Streptokokken (ASL)|10|asl
  s_bart|Bartonellose, Q-Fieber|10
 g_sero_v|Serologie: Viren
  s_hep|Hepatitisviren|10
  s_hiv|HIV|10
  s_herp|Herpesviren|10
  s_masern|Polioviren, Mumps, Masern, Röteln, Parvo B19|10
  s_ent|Entero-, Coxsackie-, Echo-, Rotaviren|10
  s_adeno|Adenoviren, RSV, (Para-)Influenzaviren|10
  s_covid|SARS-CoV-2|10
  s_fsme|FSME, LCMV|10
  s_hanta|Hantaviren|10
  s_flavi|Flaviviren|10
  s_chik|Chikungunya|10
  s_htlv|HTLV|10
 g_sero_p|Serologie: Pilze, Parasiten, Übrige
  s_asp|Aspergillus, Candida, Kryptokokken|10
  s_toxo|Toxoplasmose, Brucellose, Leptospirose|10
  s_amoe|Amöbiasis, Echinokokkose, Schistosomiasis|10
  s_leish|Leishmaniose|10
  s_tryp|Trypanosomiasis (Chagas)|10
  s_wurm|Trichinellose, Toxokariasis, Filariose|10
  s_sonst|Sonstige Serologie|10
 g_mikro|Erregernachweis
  bk|Blutkultur|10
  sputum|Sputum|10
  abstrich|Abstrich|10
  tbc|Tuberkulintest|5
  mi_igra|Interferon-γ-Test (IGRA)|10~
  mi_malaria|Malaria (Dicker Tropfen, Schnelltest)|10~
  mi_mre|MRSA-/MRGN-Screening|10
g_ustuhl|Urin und Stuhl
 g_urin|Urin
  u_stat|Urinstatus|5|u_ph,u_sg,u_leu,u_nit,u_eiw,u_glu,u_ket,u_ubg,u_bil,u_ery
  u_kult|Urinkultur|5
  u_sed|Urinsediment|5~
  u_24|24-Std.-Sammelurin|10|u24_vol,u24_eiw,u24_crcl,u24_cort
  u_acr|Albumin-Kreatinin-Quotient|5~|acr
  u_bj|Bence-Jones-Proteine|10~
  u_kat|Katecholamine, Metanephrine (24 h)|10
  u_hies|5-Hydroxyindolessigsäure (24 h)|10|hies
  u_hcg|Hormone/Schwangerschaftstest|5|u_hcg
  u_tox|Toxikologie|15
  u_ag|Legionellen-, Pneumokokken-Antigen|10~
  u_zyto|Urinzytologie|10~
 g_stuhl|Stuhl
  st_haem|Hämoccult|5
  st_bakt|TPE-R, Salmonellen, Shigellen, Yersinien, Campylobacter|10
  st_cdiff|Clostridioides difficile|10
  st_pilz|Sprosspilze|10
  st_wurm|Wurmeier, Protozoen|10
  st_krypto|Krypto-, Mikrosporidien|10
  st_hp|Helicobacter-Antigen|10~
  st_calpro|Calprotectin|10~|calpro
  st_elast|Pankreas-Elastase|10~|elast
g_roe|Röntgen
 r_schaedel|Schädel|5
 r_opg|Zähne (OPG)|5
 r_hals|Hals|5
 r_thorax|Thorax|5||n_thorax
 r_ws|Wirbelsäule|5
 r_abdomen|Abdomen|5
 r_becken|Becken|5
 r_oarm|Oberarm und Schulter|5
 r_uarm|Unterarm|5
 r_hand|Hand|5||n_hand
 r_osch|Oberschenkel|5
 r_knie|Knie|5
 r_usch|Unterschenkel|5
 r_fuss|Fuß|5||n_fuss
 r_mammo|Mammographie|5
 r_dxa|Knochendichte (DXA)|5~|tscore
 r_radik|Radikulographie (mit KM)|15
 r_myelo|Myelographie (mit KM)|15
 r_git|GIT mit KM|15
 r_uro|Urographie (mit KM)|15
g_sono|Sonographie/Farbdoppler
 so_abd|Abdomen|5
 so_niere|Niere|5
 so_gen|Geschlechtsorgane|5
 so_sd|Schilddrüse|5
 so_hirn|Gehirn|5
 so_thorax|Thorax|5
 so_lk|Lymphknoten|5
 so_mamma|Mamma|5
 so_gelenk|Gelenke und Weichteile|5
 so_tte|TTE|10
 so_tee|TEE|10
 so_stress|Stressechokardiographie|15~
 so_car|Carotis (FKDS)|10
 so_tcd|Transkranieller Doppler|10
 so_ven|FKDS Beinvenen|10
 so_art|FKDS Beinarterien|10
 so_nart|FKDS Nierenarterien|10
 so_elast|Elastographie der Leber|10~
 so_eus|Endosonographie|30
g_ct|CT
 g_ct0|Ohne KM
  ct0_kopf|CCT|20||n_cct
  ct0_hals|Hals|20
  ct0_thorax|Thorax|20||n_ctthorax
  ct0_abd|Abdomen|20
  ct0_becken|Becken|20
  ct0_ws|Wirbelsäule|20
  ct0_ext|Extremitäten|20
 g_ct1|Mit KM
  ct1_kopf|CCT|30
  ct1_hals|Hals|30
  ct1_thorax|Thorax|30
  ct1_herz|Herzkranzgefäße|30
  ct1_abd|Abdomen|30||n_ctabdomen
  ct1_becken|Becken|30
  ct1_ws|Wirbelsäule|30
  ct1_ext|Extremitäten|30
g_mrt|MRT
 g_mr0|Ohne KM
  mr0_kopf|Kopf|20||n_mrtkopf
  mr0_hals|Hals|20
  mr0_thorax|Thorax|20
  mr0_abd|Abdomen|20
  mr0_mrcp|MRCP (Gallen- und Pankreasgang)|20
  mr0_becken|Becken|20
  mr0_ws|Wirbelsäule|20
  mr0_ext|Extremitäten|20
 g_mr1|Mit KM
  mr1_kopf|Kopf|30
  mr1_hals|Hals|30
  mr1_thorax|Thorax|30
  mr1_herz|Herz|30
  mr1_mamma|Mamma|30
  mr1_abd|Abdomen|30
  mr1_becken|Becken|30
  mr1_ws|Wirbelsäule|30
  mr1_ext|Extremitäten|30
g_angio|Angiographie
 an_kopf|Kopf|30
 an_herz|Herz|30
 an_rechts|Rechtsherzkatheter|30~
 an_lunge|Lunge|30
 an_bauch|Bauchgefäße|30
 an_ext|Extremitäten|30
 an_sonst|Sonstige|30
g_szinti|Szintigraphie
 sz_sd|Schilddrüse|20
 sz_nsd|Nebenschilddrüse|20
 sz_herz|Herz|20
 sz_lunge|Lunge|20
 sz_leber|Leber|20
 sz_niere|Niere|20
 sz_kn|Knochen|20
 sz_soma|Somatostatinrezeptor|20
 sz_dat|Dopamintransporter (DaTSCAN)|30
 sz_pet|PET|30
 sz_spect|SPECT|30
g_endo|Endoskopie
 en_magen|Ösophagus/Magen|30
 en_duenn|Dünndarm|30
 en_kapsel|Videokapsel|30
 en_kolon|Rektum/Kolon|30
 en_ercp|ERCP|30
 en_ph|pH-Metrie und Manometrie|15~
 en_larynx|Kehlkopf|30
 en_lunge|Bronchien/Lunge|30
 en_thorako|Thorakoskopie|30
 en_lapa|Laparoskopie|30
 en_blase|Harnleiter/Blase|30
 en_zervix|Zervix/Plazenta|30
 en_gelenk|Gelenke|30
g_punktion|Punktion/Biopsie
 px_liquor|Liquor|10|liq_zell,liq_eiw,liq_glu,liq_lak
 px_gelenk|Gelenk|10
 px_pleura|Pleura|30
 px_aszites|Aszites|30
 px_perikard|Perikard|30
 px_km|Knochenmark|30
 px_lk|Lymphknoten|30
 px_haut|Haut|30
 px_muskel|Muskel|30
 px_nerv|Nerv|30
 px_knochen|Knochen|30
 px_leber|Leber|30
 px_niere|Niere|30
 px_lunge|Lunge|30
 px_herz|Herzmuskel|30
 px_gehirn|Gehirn/Schädel|30
 px_sd|Schilddrüse|30
 px_mamma|Mamma|30
 px_prostata|Prostata|30
 px_magen|Magen|30
 px_darm|Darm|30
 px_rektum|Rektum|30
 px_arterie|Arterie|30
 px_vene|Vene|30
g_fach|Nerven, Sinne und Lunge
 g_neuro|Neurologische Diagnostik
  eeg|EEG|10||n_eeg
  emg|EMG/ENG|10
  evp|Evozierte Potenziale|10
  kog|Kognitive Tests|5~|mmst,moca
 g_sinne|Haut und Sinnesorgane
  haut|Haut|5~
  derm|Dermatologischer Test/Allergietest|5
  augen|Augen|5~||n_fundus
  iod|Augeninnendruck|5~|iod
  ohren|Ohren|5~||n_ohr
  audio|Hörtest (Audiometrie)|5~
  geruch|Geruch|5~
  geschmack|Geschmack|5~
  zahn|Zahnstatus|10
 g_funktion|Lunge und Schlaf
  lufu|Lungenfunktion|10
  body|Bodyplethysmographie|10~
  dlco|Diffusionskapazität (DLCO)|10|dlco
  provo|Bronchialer Provokationstest|10
  spiroerg|Spiroergometrie|15~
  poly|Schlaflabor (Polysomnographie)|20~
g_sonst|Genetik und Weiteres
 gen|Genetische Testung|15~
 ngs|Neugeborenenscreening|10
 schweiss|Schweißtest|10~|schw
 atem|Atemtests (H₂, ¹³C)|10~
`;
const CATVER = 2,
  CAT1 =
    'anamnese famanamnese ku g_sinne(augen ohren geruch geschmack haut) g_ekg(ekg ekg12) g_funktion(lzekg belekg abdm lufu body kipptisch) g_punktion(px_arterie px_vene px_darm px_gelenk px_herz px_km px_leber px_liquor px_gehirn px_lunge px_lk px_magen px_muskel px_niere px_rektum) g_labor(serum g_blut(bsg bbk bbg gerinnung thrombo bga elektro leber pankreas herz niere hba1c lipide proteine elpho ddimer g_hormone(h_hypo h_sd h_pankreas h_sex h_nn h_sonst) g_tumor(tm_afp tm_ca tm_calc tm_cea tm_cyfra tm_hcg tm_nse tm_nmp tm_phos tm_psa tm_scc tm_tk tm_tg tm_sonst) vitamine spuren eisen g_tox(tox_n tox_e tox_m) bk bgr hla g_immun(ak_achr ak_ama ak_ana ak_dns ak_apl ak_canca ak_dm ak_panca ak_pca ak_rf ak_sd ak_ger ak_sonst) eryenz) g_sero(s_borr s_lues s_camp s_chlam s_toxo s_rick s_asp s_amoe s_pert s_herp s_fsme s_ent s_masern s_adeno s_hiv s_hanta s_hep s_flavi s_sonst) g_urin(u_stat u_kult u_24 u_hcg u_tox u_sed) g_stuhl(st_haem st_bakt st_cdiff st_pilz st_wurm st_krypto) sputum abstrich) g_bild(g_roe(r_schaedel r_hals r_thorax r_ws r_abdomen r_becken r_oarm r_uarm r_hand r_osch r_usch r_fuss r_radik r_myelo r_git r_uro) g_sono(so_abd so_sd so_hirn so_car so_tte so_tee so_ven so_art so_gen so_niere so_thorax) g_ct(g_ct0(ct0_kopf ct0_hals ct0_thorax ct0_abd ct0_becken ct0_ext) g_ct1(ct1_kopf ct1_hals ct1_thorax ct1_abd ct1_becken ct1_ext)) g_mrt(g_mr0(mr0_kopf mr0_hals mr0_thorax mr0_abd mr0_becken mr0_ext) g_mr1(mr1_kopf mr1_hals mr1_thorax mr1_abd mr1_becken mr1_ext)) g_angio(an_kopf an_herz an_ext an_sonst) g_szinti(sz_sd sz_herz sz_kn sz_leber sz_lunge sz_niere sz_pet sz_spect) g_endo(en_magen en_duenn en_kolon en_lunge en_blase en_zervix en_gelenk en_thorako en_lapa)) g_neuro(eeg emg evp psych) g_sonst(gcs ngs impf zahn ogtt derm tbc gen)';
/* Laborparameter: ID | Name | Einheit | unten | oben | Normalwert   (Männer;Frauen bei unterschiedlichen Grenzen) */
const PARAMS = `
na|Natrium|mmol/l|135|145|140
k|Kalium|mmol/l|3,5|5,0|4,2
cl|Chlorid|mmol/l|95|110|102
ca|Calcium (gesamt)|mmol/l|2,20|2,65|2,40
caion|Calcium (ionisiert)|mmol/l|1,15|1,32|1,22
mg|Magnesium|mmol/l|0,70|1,10|0,85
phos|Phosphat|mmol/l|0,84|1,45|1,10
krea|Kreatinin|mg/dl|0,7;0,5|1,2;0,9|0,9;0,7
hst|Harnstoff|mg/dl|17|43|28
gfr|eGFR|ml/min/1,73 m²|90||>90
hs|Harnsäure|mg/dl|3,4;2,4|7,0;5,7|5,1;4,2
glu|Glukose (nüchtern)|mg/dl|70|99|86
got|GOT (AST)|U/l||50;35|24;21
gpt|GPT (ALT)|U/l||50;35|26;20
ggt|γ-GT|U/l||60;40|28;19
ap|Alkalische Phosphatase|U/l|40;35|130;105|76;68
bili|Bilirubin (gesamt)|mg/dl||1,1|0,6
bilid|Bilirubin (direkt)|mg/dl||0,3|0,1
che|Cholinesterase|kU/l|5,3;4,3|12,9;11,3|8,6;7,6
ldh|LDH|U/l|135|250|178
ck|CK|U/l||190;170|96;74
ckmb|CK-MB|U/l||24|11
myo|Myoglobin|µg/l||72;58|38;30
tnt|Troponin T (hs)|ng/l||14|<5
bnp|NT-proBNP|ng/l||125|48
lip|Lipase|U/l||60|31
amy|Amylase|U/l|28|100|58
crp|CRP|mg/l||5|<1
pct|Procalcitonin|µg/l||0,1|<0,05
tp|Gesamteiweiß|g/dl|6,4|8,3|7,2
alb|Albumin|g/dl|3,5|5,2|4,4
bsg1|BSG (1. Stunde)|mm||15;20|6;9
leuk|Leukozyten|/nl|4,0|10,0|6,6
ery|Erythrozyten|/pl|4,3;3,8|5,9;5,2|5,0;4,5
hb|Hämoglobin|g/dl|13,5;12,0|17,5;16,0|15,1;13,8
hkt|Hämatokrit|%|40;35|52;47|45;41
mcv|MCV|fl|80|96|89
mch|MCH|pg|28|33|30
mchc|MCHC|g/dl|33|36|34
thr|Thrombozyten|/nl|150|400|248
seg|Segmentkernige Neutrophile|%|50|70|60
stab|Stabkernige Neutrophile|%|0|5|2
lym|Lymphozyten|%|25|45|30
mono|Monozyten|%|2|8|5
eos|Eosinophile|%|1|4|2
baso|Basophile|%|0|1|1
quick|Quick|%|70|120|98
inr|INR||0,85|1,15|1,0
ptt|aPTT|s|24|36|29
fib|Fibrinogen|g/l|1,8|3,5|2,7
at3|Antithrombin|%|80|120|102
protc|Protein C|%|70|140|104
prots|Protein S (frei)|%|70;60|140;130|98;88
fvl|Faktor-V-Leiden-Mutation|=negativ
ptmut|Prothrombin-G20210A-Mutation|=negativ
lupus|Lupus-Antikoagulans|=negativ
ph|pH (arteriell)||7,35|7,45|7,40
pco2|pCO₂|mmHg|35|45|40
po2|pO₂|mmHg|75|100|92
hco3|Standardbikarbonat|mmol/l|22|26|24
be|Base Excess|mmol/l|-2|3|0
so2|O₂-Sättigung|%|94|98|97
lak|Laktat|mmol/l|0,5|2,2|1,0
a1c|HbA1c|%||5,7|5,2
chol|Gesamtcholesterin|mg/dl||200|178
ldl|LDL-Cholesterin|mg/dl||116|102
hdl|HDL-Cholesterin|mg/dl|40;45||52;60
tg|Triglyceride|mg/dl||150|94
e_alb|Albumin|%|55|69|62
e_a1|α₁-Globuline|%|1,5|4,0|2,6
e_a2|α₂-Globuline|%|8|13|9,6
e_b|β-Globuline|%|7|15|10,3
e_g|γ-Globuline|%|9|18|15,5
ddim|D-Dimere|mg/l||0,5|0,2
tsh|TSH|mU/l|0,4|4,0|1,6
ft3|fT3|ng/l|2,0|4,4|3,1
ft4|fT4|ng/l|9,3|17,0|12,6
pth|Parathormon (intakt)|ng/l|15|65|36
acth|ACTH (8 Uhr)|ng/l|7|63|26
prl|Prolaktin|µg/l|4;5|15;23|8;11
lh|LH|U/l|1,7;2,4|8,6;12,6|4,2;6,1
fsh|FSH|U/l|1,5;3,5|12,4;12,5|4,8;6,2
insulin|Insulin (nüchtern)|mU/l|2|25|8
cpep|C-Peptid (nüchtern)|µg/l|1,1|4,4|2,0
testo|Testosteron (gesamt)|µg/l|2,5;0,1|8,4;0,5|5,1;0,3
oestr|Östradiol|ng/l|11;12|43;233|26;88
prog|Progesteron|µg/l|0,1;0,1|0,2;24|0,1;1,2
cort|Cortisol (8 Uhr)|µg/dl|6,2|19,4|13,1
aldo|Aldosteron (liegend)|ng/l|20|180|84
renin|Renin (liegend)|ng/l|2|24|9
dheas|DHEA-S|µg/dl|80;35|560;430|280;170
metan|Freie Metanephrine (Plasma)|ng/l||90|38
gastrin|Gastrin|ng/l||100|42
igf1|IGF-1|µg/l|80|240|146
epo|Erythropoetin|U/l|4|26|11
afp|AFP|µg/l||7|2,6
ca125|CA 125|U/ml||35|12
ca153|CA 15-3|U/ml||28|14
ca199|CA 19-9|U/ml||37|9
calcit|Calcitonin|ng/l||10;5|<2
cea|CEA|µg/l||5|1,4
cyfra|CYFRA 21-1|µg/l||3,3|1,2
hcg|β-HCG|U/l||5|<1
nse|NSE|µg/l||16|8,3
pap|Saure Prostataphosphatase|µg/l||3|1,1
psa|PSA|µg/l||4|0,9
scc|SCC-Antigen|µg/l||1,5|0,7
thg|Thyreoglobulin|µg/l||55|14
vitd|25-OH-Vitamin D|µg/l|20|60|33
b12|Vitamin B12|ng/l|200|900|430
fols|Folsäure|µg/l|4|20|9,2
zink|Zink|µg/dl|60|120|88
selen|Selen|µg/l|70|120|92
fe|Eisen|µg/dl|60;40|160;150|104;92
ferr|Ferritin|µg/l|30;15|300;150|124;62
transf|Transferrin|mg/dl|200|360|268
tsat|Transferrinsättigung|%|16|45|28
cu|Kupfer|µg/dl|70;80|140;155|98;112
coer|Coeruloplasmin|mg/dl|20|60|32
ak_achr|Acetylcholin-Rezeptor-AK|nmol/l||0,4|<0,1
ak_ama|AMA-Titer|=<1:80
ak_ana|ANA-Titer|=<1:80
ak_dns|Anti-dsDNS-AK|U/ml||20|4
ak_apl|Anticardiolipin-AK (IgG)|U/ml||10|3
ak_canca|c-ANCA (PR3)|=negativ
ak_panca|p-ANCA (MPO)|=negativ
ak_gad|GAD65-AK|=negativ
ak_ia2|IA-2-AK|=negativ
ak_pca|Parietalzell-AK|=negativ
ak_rf|Rheumafaktor|U/ml||14|<10
ak_ccp|Anti-CCP-AK|U/ml||17|<7
ak_tpo|TPO-AK|U/ml||34|<10
ak_tg|Thyreoglobulin-AK|U/ml||115|18
ak_trak|TSH-Rezeptor-AK (TRAK)|U/l||1,75|<0,8
g6pd|Glukose-6-Phosphat-Dehydrogenase|U/g Hb|7|20|11
pk|Pyruvatkinase|U/g Hb|9|22|14
liq_zell|Zellzahl|/µl||5|2
liq_eiw|Gesamteiweiß|mg/dl|15|45|32
liq_glu|Glukose|mg/dl|50|75|60
liq_lak|Laktat|mmol/l||2,1|1,5
u_ph|pH-Wert||5|8|6,0
u_sg|Spezifisches Gewicht|g/ml|1,005|1,030|1,016
u_leu|Leukozyten|=negativ
u_nit|Nitrit|=negativ
u_eiw|Eiweiß|=negativ
u_glu|Glukose|=negativ
u_ket|Ketonkörper|=negativ
u_ubg|Urobilinogen|=normal
u_bil|Bilirubin|=negativ
u_ery|Blut|=negativ
u24_vol|Sammelvolumen|ml/24 h|800|2500|1600
u24_eiw|Gesamteiweiß|mg/24 h||150|80
u24_crcl|Kreatinin-Clearance|ml/min|97;88|140;128|118;106
u24_cort|Freies Cortisol|µg/24 h||50|24
u_hcg|HCG im Urin|=negativ
ogtt0|Glukose nüchtern|mg/dl|70|99|88
ogtt2|Glukose nach 2 h|mg/dl||140|112
abi|Knöchel-Arm-Index||0,9|1,3|1,08
nh3|Ammoniak|µmol/l|11|55;48|28;25
immfix|Immunfixation|=kein monoklonales Protein
kappa|Freie κ-Leichtketten|mg/l|3,3|19,4|11,2
lambda|Freie λ-Leichtketten|mg/l|5,7|26,3|13,6
flcq|κ/λ-Quotient||0,26|1,65|0,82
igg|IgG|g/l|7,0|16,0|11,2
iga|IgA|g/l|0,7|4,0|2,1
igm|IgM|g/l|0,4|2,3|1,1
ige|IgE (gesamt)|U/ml||100|22
c3|C3|g/l|0,9|1,8|1,2
c4|C4|g/l|0,1|0,4|0,24
hapto|Haptoglobin|g/l|0,3|2,0|1,1
reti|Retikulozyten|%|0,5|2,0|1,1
coombs|Direkter Coombs-Test|=negativ
hba1|HbA₁|%|95|98,5|97,2
hba2|HbA₂|%|1,5|3,5|2,4
hbf|HbF|%||1|0,4
cohb|CO-Hb (Nichtraucher)|%||3|0,8
methb|Met-Hb|%||1,5|0,5
dexa|Cortisol nach 1 mg Dexamethason|µg/dl||1,8|1,0
synac|Cortisol 60 min nach ACTH|µg/dl|18||24,5
gh|Wachstumshormon nach Glukose|µg/l||0,4|0,1
cga|Chromogranin A|µg/l||100|46
b2m|β₂-Mikroglobulin|mg/l|0,8|2,4|1,6
s100|S100|µg/l||0,1|0,04
ena|ENA-Screening|=negativ
gbm|Anti-GBM-AK|=negativ
lkm|LKM-, SLA-, Aktin-AK|=negativ
ttg|Transglutaminase-IgA|U/ml||10|<2
aqp4|Aquaporin-4-AK|=negativ
mog|MOG-AK|=negativ
neuak|Antineuronale AK|=negativ
hautak|Desmoglein-, BP180-AK|=negativ
asl|Antistreptolysin-Titer|IU/ml||200|80
acr|Albumin-Kreatinin-Quotient|mg/g||30|8
hies|5-Hydroxyindolessigsäure|mg/24 h|2|9|4,6
calpro|Calprotectin|µg/g||50|18
elast|Pankreas-Elastase|µg/g|200||430
tscore|T-Wert|SD|-1,0||0,3
mmst|MMST|Punkte|27|30|30
moca|MoCA|Punkte|26|30|29
iod|Augeninnendruck|mmHg|10|21|15
dlco|DLCO, Anteil vom Soll|%|75|125|98
schw|Chlorid im Schweiß|mmol/l||30|14
`;
/* Normalbefunde mit eigenem Text; alle übrigen zeigen nur den Schriftzug „Normalbefund“ */
const NORMALTEXT = {
  gcs: 'GCS 15 (Augen 4, verbal 5, motorisch 6)',
  bgr: 'A Rh positiv',
  bk: 'Kein Keimwachstum nach 5 Tagen',
  u_kult: 'Kein signifikantes Keimwachstum',
  st_haem: 'Negativ',
  mi_igra: 'Negativ',
  mi_malaria: 'Keine Plasmodien nachweisbar',
  mi_mre: 'Negativ',
  u_bj: 'Negativ',
  u_ag: 'Negativ',
  st_hp: 'Negativ',
  atem: 'Kein pathologischer Anstieg',
  ft_durst: 'Die Urinosmolalität steigt beim Dursten auf über 800 mosmol/kg.',
  ft_fasten: 'Keine Hypoglykämie, Insulin und C-Peptid fallen angemessen ab.',
  impf: 'Impfschutz vollständig nach STIKO',
  anamnese: 'Keine weiteren relevanten Angaben',
  famanamnese: 'Familienanamnese leer'
};
const lines = s => s.trim().split('\n');
function catalogTree() {
  const root = [],
    stack = [{ d: -1, k: root }];
  for (const l of CATALOG.replace(/^\n|\n$/g, '').split('\n')) {
    const d = l.match(/^ */)[0].length,
      [id, label, price, labs, img] = l.trim().split('|'),
      n = { id, label };
    if (price !== undefined && price !== '') {
      n.price = parseFloat(price);
      if (price.endsWith('~')) n.est = true;
    } else n.k = [];
    if (labs) n.labs = labs.split(',');
    if (img) n.img = img;
    while (stack[stack.length - 1].d >= d) stack.pop();
    stack[stack.length - 1].k.push(n);
    if (n.k) stack.push({ d, k: n.k });
  }
  return root;
}
function catalogParams(sex) {
  const o = {},
    w = sex === 'w' ? 1 : 0,
    pick = s => {
      const p = (s || '').split(';');
      return p[w] ?? p[0];
    };
  for (const l of lines(PARAMS)) {
    const [id, n, u, lo, hi, v] = l.split('|');
    if (u && u[0] === '=') o[id] = { n, u: '', ref: u.slice(1), v: u.slice(1) };
    else o[id] = { n, u, lo: pick(lo), hi: pick(hi), v: pick(v) };
  }
  return o;
}
/* Baum nach der aktuellen Gliederung ordnen. add: fehlende Untersuchungen ergänzen, sonst nur umsortieren.
   Bezeichnung, Preis, Laborwerte und eigene Untersuchungen des Falls bleiben, wie sie sind. Rückgabe: neue IDs */
const cat1Parents = () => {
  const o = {},
    st = [''];
  let last = '';
  for (const t of CAT1.match(/[a-z0-9_]+|[()]/g)) {
    if (t === '(') st.push(last);
    else if (t === ')') st.pop();
    else {
      o[t] = st[st.length - 1];
      last = t;
    }
  }
  return o;
};
function isCat1(tree) {
  const P1 = cat1Parents();
  let ok = tree.length > 0;
  walkTree(tree, (n, p) => {
    const up = p.length ? p[p.length - 1].id : '';
    if (n.id in P1 ? P1[n.id] !== up : n.k) ok = false;
  });
  return ok;
}
/* Namen eigener Untersuchungen: Was der Autor schon selbst angelegt hat, kommt nicht noch einmal dazu */
const ownNames = kc => {
  const known = new Set(),
    s = new Set();
  walkTree(catalogTree(), n => {
    known.add(n.id);
  });
  walkTree(kc.tree, n => {
    if (!n.k && !known.has(n.id)) s.add(norm(n.label).trim());
  });
  return s;
};
function arrangeTree(kc, add) {
  const mine = ownNames(kc);
  const P1 = cat1Parents(),
    G = {},
    known = new Set(),
    have = new Map(),
    own = [],
    neu = [],
    tpl = catalogTree();
  walkTree(tpl, n => {
    known.add(n.id);
  });
  const scan = (ks, up) => {
    for (const n of ks) {
      if (n.k) {
        if (known.has(n.id) || n.id in P1) scan(n.k, n.id);
        else {
          own.push([n, up]);
          walkTree([n], x => {
            if (!x.k) have.set(x.id, null);
          });
        }
      } else if (known.has(n.id)) have.set(n.id, n);
      else own.push([n, up]);
    }
  };
  scan(kc.tree, '');
  const go = ks =>
      ks
        .map(n => {
          if (n.k) {
            G[n.id] = n;
            n.k = go(n.k);
            return n;
          }
          if (have.has(n.id)) return have.get(n.id);
          if (!add || mine.has(norm(n.label).trim())) return null;
          neu.push(n.id);
          return n;
        })
        .filter(Boolean),
    tree = go(tpl);
  for (const [n, up] of own) (G[up] ? G[up].k : tree).push(n);
  const prune = ks => ks.filter(n => !n.k || !(n.id in G) || (n.k = prune(n.k)).length);
  kc.tree = prune(tree);
  kc.cat = CATVER;
  return neu;
}
const missingItems = kc => {
  const have = new Set(),
    a = [],
    mine = ownNames(kc);
  walkTree(kc.tree, n => {
    have.add(n.id);
  });
  walkTree(catalogTree(), n => {
    if (!n.k && !have.has(n.id) && !mine.has(norm(n.label).trim())) a.push(n);
  });
  return a;
};
const walkTree = (tree, f, path = []) => {
  for (const n of tree || []) {
    f(n, path);
    if (Array.isArray(n.k)) walkTree(n.k, f, [...path, n]);
  }
};
const findItem = (kc, id) => {
  let r = null;
  walkTree(kc.tree, (n, p) => {
    if (n.id === id) r = { n, p };
  });
  return r;
};
const itemPath = (kc, id) => {
  const r = findItem(kc, id);
  return r ? [...r.p.map(x => x.label), r.n.label] : [id];
};
/* Eindeutige Kurzbezeichnung: „CT Abdomen mit KM“, „Röntgen Thorax“, „Urin: Toxikologie“ */
const itemLabel = (kc, id) => {
  const p = itemPath(kc, id),
    n = p.length,
    own = p[n - 1],
    up = p[n - 2] || '';
  if (/^MRCP/.test(own)) return 'MRCP';
  if (n > 2 && /^(Ohne|Mit) KM$/.test(up))
    return `${p[n - 3]} ${own} ${up[0].toLowerCase() + up.slice(1)}`.replace('CT CCT', 'CCT');
  if (
    /^(PET|SPECT|Thorakoskopie|Laparoskopie|Radikulographie|Myelographie|Urographie|GIT|Mammographie|Knochendichte|Rechtsherz|ERCP|Videokapsel|pH-Metrie)/.test(
      own
    )
  )
    return own;
  if (['Röntgen', 'Szintigraphie', 'Angiographie', 'Endoskopie'].includes(up)) return `${up} ${own}`;
  if (up === 'Punktion/Biopsie') return `Punktion/Biopsie ${own}`;
  if (up === 'Sonographie/Farbdoppler')
    return /^(TTE|TEE|FKDS|Carotis|Stressecho|Transkranieller|Endosono|Elastographie)/.test(own)
      ? own
      : `Sonographie ${own}`;
  if (up === 'Urin' && /^(Toxikologie|Hormone)/.test(own)) return `Urin: ${own}`;
  if (up === 'Stuhl' && own !== 'Hämoccult') return `Stuhl: ${own}`;
  if (/^Serologie/.test(up) && !/erolog/.test(own)) return `Serologie ${own}`;
  return own;
};
const dn = s => {
  const m = String(s ?? '')
    .replace(/\u2212/g, '-')
    .replace(/(\d)\.(?=\d{3}(\D|$))/g, '$1')
    .match(/-?\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(',', '.')) : NaN;
};
/* '' = unauffällig, 'h' = erhöht, 'l' = erniedrigt, 'x' = auffällig (Text) */
function labFlag(p) {
  if (!p || p.v === '' || p.v == null) return '';
  if (p.flag !== undefined) return p.flag;
  if (p.ref !== undefined && p.lo === undefined && p.hi === undefined)
    return String(p.v).trim().toLowerCase() === String(p.ref).trim().toLowerCase() ? '' : 'x';
  const v = dn(p.v),
    t = String(p.v).trim(),
    lo = dn(p.lo),
    hi = dn(p.hi);
  if (Number.isNaN(v)) return '';
  if (/^[<≤]/.test(t)) return !Number.isNaN(lo) && v <= lo ? 'l' : '';
  if (/^[>≥]/.test(t)) return !Number.isNaN(hi) && v >= hi ? 'h' : '';
  return !Number.isNaN(lo) && v < lo ? 'l' : !Number.isNaN(hi) && v > hi ? 'h' : '';
}
const labRef = p =>
  p.ref !== undefined && p.lo === undefined && p.hi === undefined
    ? p.ref
    : p.lo && p.hi
      ? `${String(p.lo).replace('-', '\u2212')}\u2013${p.hi}`
      : p.hi
        ? `< ${p.hi}`
        : p.lo
          ? `> ${String(p.lo).replace('-', '\u2212')}`
          : '';
const itemAbnormal = (kc, n) => (n.labs || []).some(id => labFlag(kc.params[id]));
const STATES = [
  ['normal', 'Normalbefund'],
  ['befund', 'Eigener Befund'],
  ['nd', 'Nicht durchführbar'],
  ['abgelehnt', 'Vom Patienten abgelehnt'],
  ['fehlt', 'Nicht vorhanden'],
  ['leer', 'Noch leer']
];
const STATETXT = {
  normal: 'Normalbefund',
  nd: 'Nicht durchführbar',
  abgelehnt: 'Vom Patienten abgelehnt',
  fehlt: 'Nicht vorhanden',
  leer: 'Kein Befund hinterlegt'
};
/* Befund eines Eintrags; fehlt er ganz, gilt „leer“ */
const findingOf = (kc, id) => kc.findings[id] || { state: 'leer', text: '', media: [] };
/* Was zählt als auffällig (für Liste, Prüfung und PDF)? */
const isAbn = (kc, n) => {
  const f = findingOf(kc, n.id);
  return (
    f.state === 'befund' || f.state === 'nd' || f.state === 'abgelehnt' || f.state === 'fehlt' || itemAbnormal(kc, n)
  );
};
