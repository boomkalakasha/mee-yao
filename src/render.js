/* Mee-Yao's original cat drawings are compiled once into reusable Canvas paths.
   The artist's joint hierarchy is kept intact in every pose. */
(() => {
'use strict';
const W = 960, H = 540, TAU = Math.PI * 2;
const NAMES = ['Goldie', 'Bailey', 'Boss'];
const ACCENT = ['#ffc372', '#b6b7fa', '#ff8476'];
const INK = '#101c2b', MINT = '#80e1c9', HONEY = '#ffca79', ROSE = '#ff8276';
const ART = [
  "<g stroke-linecap=\"round\" stroke-linejoin=\"round\"><g data-part=\"tail\"><desc>-52 -67</desc><use href=\"#paint-0-tail\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-0-tail\"><g data-part=\"tailtip\"><desc>-107 -94</desc><path d=\"M-112-92 Q-119-103-118-113 C-118-124-111-132-101-133 Q-95-134-93-129 Q-91-125-99-122 Q-109-116-106-106 Q-104-100-102-97 Q-100-91-105-89 Q-110-88-112-92Z\" fill=\"#ef993f\"/><path d=\"M-116-99 Q-113-102-106-103 L-105-109 Q-111-108-118-107Z\" fill=\"#83432e\"/><path d=\"M-118-112 Q-112-114-107-112 L-105-117 Q-108-119-115-119Z\" fill=\"#83432e\"/><path d=\"M-109-128 Q-101-135-96-131 Q-92-129-94-126 L-101-121 Q-104-125-109-125Z\" fill=\"#ffc770\"/><path d=\"M-115-120 Q-110-130-102-130\" fill=\"none\" stroke=\"#ffc770\" stroke-width=\"1.05\"/></g><path d=\"M-49-74 C-64-72-82-64-96-77 Q-101-83-102-95 Q-103-100-107-100 Q-113-100-113-94 C-111-73-100-62-87-59 Q-68-54-49-61Z\" fill=\"#ef993f\"/><path d=\"M-102-82 Q-108-83-111-80 L-108-75 Q-105-78-98-77Z M-95-74 Q-99-72-100-68 L-94-65 Q-93-69-90-71Z M-80-68 Q-83-63-82-59 L-75-59 Q-78-65-75-67Z M-65-69 Q-65-63-61-61 L-55-62 Q-60-66-58-70Z\" fill=\"#83432e\"/><path d=\"M-100-78 Q-87-65-73-67\" fill=\"none\" stroke=\"#ffc770\" stroke-width=\"1.15\"/></g></g><g data-part=\"hindF\"><desc>-43 -63</desc><use href=\"#paint-0-hindF\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-0-hindF\"><g data-part=\"hindFk\"><desc>-54 -34</desc><g transform=\"translate(-54 -34)\"><path d=\"M-6-5 Q3-10 7-3 Q10 3 5 8 L-17 20 L-14 25 Q-8 26 -4 29 Q-1 34 -10 34 L-20 34 Q-25 33 -26 26 L-28 19 Q-29 16 -24 12Z\" fill=\"#985039\"/><path d=\"M-6 1 Q-8 11 -26 17 L-23 26 Q-22 32 -17 34 L-20 34 Q-26 33 -27 25 L-28 18 Q-29 16 -22 10Z\" fill=\"#814a3e\"/><path d=\"M-18 25 Q-10 25 -5 29 L-5 31 Q-11 31 -16 33Z\" fill=\"#cb6b32\"/><path d=\"M-10 28 Q-7 30 -7 33 M-15 29 Q-12 31 -13 33\" fill=\"none\" stroke=\"#814a3e\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(-43 -63)\"><g transform=\"matrix(1 0 -0.2500 0.9062 0 0)\"><path d=\"M-13-11 Q2-18 14-8 Q22-1 18 12 Q17 18 9 25 L4 33 Q2 38-5 37 Q-11 36-9 30 L-6 20 Q-18 16-20 5 Q-21-4-13-11Z\" fill=\"#985039\"/><path d=\"M14 9 Q11 22 0 27 L-3 35 Q-5 39-9 34 L-5 21 Q4 17 14 9Z\" fill=\"#814a3e\"/><path d=\"M-16 1 Q-5 9 8 6 Q-1 12-12 7Z M-13 11 Q-6 15 3 13 Q-1 18-6 18Z\" fill=\"#83432e\"/></g></g></g></g><g data-part=\"frontF\"><desc>41 -66</desc><use href=\"#paint-0-frontF\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-0-frontF\"><g data-part=\"frontFk\"><desc>43 -34</desc><g transform=\"translate(43 -34)\"><path d=\"M-6-5 Q2-9 7-3 Q8 8 15 22 Q17 26 23 26 Q30 27 29 31 Q26 35 15 34 Q9 34 6 29 L-5 8 Q-8 2-6-5Z\" fill=\"#985039\"/><path d=\"M-5 2 Q-2 14 9 28 Q13 33 19 34 L14 34 Q8 34 6 28 L-6 8Z\" fill=\"#814a3e\"/><path d=\"M13 24 Q17 26 24 27 Q28 28 28 31 Q22 31 19 32 L13 32Z\" fill=\"#cb6b32\"/><path d=\"M24 29 Q27 30 26 33 M19 30 Q21 31 21 34\" fill=\"none\" stroke=\"#814a3e\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(41 -66)\"><g transform=\"matrix(1 0 0.1562 1.0000 0 0)\"><path d=\"M-7-10 Q2-15 12-7 Q14 2 8 14 Q4 22 5 31 Q5 38-2 39 Q-10 39-11 31 L-11 19 Q-12 8-7-10Z\" fill=\"#985039\"/><path d=\"M-9 1 Q-4 9-5 18 Q-8 28-4 37 Q-11 38-11 29 L-11 13Z\" fill=\"#814a3e\"/><path d=\"M-10 12 Q-5 17 6 14 L4 18 Q-2 20-10 18Z M-10 23 Q-4 25 4 21 L4 25 Q-2 29-10 27Z\" fill=\"#83432e\"/></g></g></g></g><g data-part=\"hindN\"><desc>-37 -64</desc><use href=\"#paint-0-hindN\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-0-hindN\"><g data-part=\"hindNk\"><desc>-36 -34</desc><g transform=\"translate(-36 -34)\"><path d=\"M-6-5 Q3-10 7-3 Q10 3 5 8 L-14 20 L-11 25 Q-5 26 -1 29 Q2 34 -7 34 L-17 34 Q-22 33 -23 26 L-25 19 Q-26 16 -21 12Z\" fill=\"#ef993f\"/><path d=\"M-6 1 Q-8 11 -23 17 L-20 26 Q-19 32 -14 34 L-17 34 Q-23 33 -24 25 L-25 18 Q-26 16 -19 10Z\" fill=\"#cb6b32\"/><path d=\"M-15 25 Q-7 25 -2 29 L-2 31 Q-8 31 -13 33Z\" fill=\"#ffc770\"/><path d=\"M-7 28 Q-4 30 -4 33 M-12 29 Q-9 31 -10 33\" fill=\"none\" stroke=\"#cb6b32\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(-37 -64)\"><g transform=\"matrix(1 0 0.1250 0.9375 0 0)\"><path d=\"M-13-11 Q2-18 14-8 Q22-1 18 12 Q17 18 9 25 L4 33 Q2 38-5 37 Q-11 36-9 30 L-6 20 Q-18 16-20 5 Q-21-4-13-11Z\" fill=\"#ef993f\"/><path d=\"M14 9 Q11 22 0 27 L-3 35 Q-5 39-9 34 L-5 21 Q4 17 14 9Z\" fill=\"#cb6b32\"/><path d=\"M-16 1 Q-5 9 8 6 Q-1 12-12 7Z M-13 11 Q-6 15 3 13 Q-1 18-6 18Z\" fill=\"#83432e\"/></g></g></g></g><g data-part=\"frontN\"><desc>34 -67</desc><use href=\"#paint-0-frontN\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-0-frontN\"><g data-part=\"frontNk\"><desc>31 -34</desc><g transform=\"translate(31 -34)\"><path d=\"M-6-5 Q2-9 7-3 Q8 8 17 22 Q19 26 25 26 Q32 27 31 31 Q28 35 17 34 Q11 34 8 29 L-5 8 Q-8 2-6-5Z\" fill=\"#ef993f\"/><path d=\"M-5 2 Q-2 14 11 28 Q15 33 21 34 L16 34 Q10 34 8 28 L-6 8Z\" fill=\"#cb6b32\"/><path d=\"M15 24 Q19 26 26 27 Q30 28 30 31 Q24 31 21 32 L15 32Z\" fill=\"#ffc770\"/><path d=\"M26 29 Q29 30 28 33 M21 30 Q23 31 23 34\" fill=\"none\" stroke=\"#cb6b32\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(34 -67)\"><g transform=\"matrix(1 0 0.0000 1.0312 0 0)\"><path d=\"M-7-10 Q2-15 12-7 Q14 2 8 14 Q4 22 5 31 Q5 38-2 39 Q-10 39-11 31 L-11 19 Q-12 8-7-10Z\" fill=\"#ef993f\"/><path d=\"M-9 1 Q-4 9-5 18 Q-8 28-4 37 Q-11 38-11 29 L-11 13Z\" fill=\"#cb6b32\"/><path d=\"M-10 12 Q-5 17 6 14 L4 18 Q-2 20-10 18Z M-10 23 Q-4 25 4 21 L4 25 Q-2 29-10 27Z\" fill=\"#83432e\"/></g></g></g></g><path d=\"M-62-68 Q-59-84-45-90 Q-29-97-7-89 C10-84 27-82 41-94 L54-96 Q65-78 56-61 Q49-45 30-41 Q19-40 8-45 Q-1-49-14-45 Q-35-37-51-43 Q-69-50-62-68Z\" fill=\"#ef993f\" stroke=\"#201c2c\" stroke-width=\"2.0\"/><path d=\"M-60-62 Q-49-47-28-50 Q-11-56 3-52 Q17-48 26-49 Q42-53 53-73 Q57-74 58-67 Q53-50 38-44 Q21-36 9-45 Q-4-51-20-44 Q-42-37-56-47 Q-62-52-60-62Z\" fill=\"#cb6b32\"/><path d=\"M-58-76 Q-48-89-36-90 Q-23-92-10-87 Q-27-90-36-87 L-33-86 Q-47-86-58-76Z\" fill=\"#ffc770\"/><path d=\"M-47-88 Q-48-79-38-68 Q-50-74-53-83Z M-35-91 Q-37-81-23-67 Q-39-74-42-89Z M-23-91 Q-14-81-4-78 Q-16-78-30-89Z M-3-87 Q3-75 17-68 Q7-68-3-77 Q2-67 9-63 Q-6-66-14-88Z M15-83 Q21-74 29-74 Q25-70 17-74 L8-83Z\" fill=\"#83432e\"/><path d=\"M-39-58 Q-31-60-22-65 Q-28-58-36-56Z M-17-55 Q-12-61-5-62 Q-8-57-14-55Z\" fill=\"#cb6b32\"/><g transform=\"translate(-3 5)\"><path d=\"M33-90 Q37-78 51-75 L53-70 Q37-72 29-86Z\" fill=\"#966234\" stroke=\"#201c2c\" stroke-width=\"1.0\"/><path d=\"M31-87 Q38-76 51-74\" fill=\"none\" stroke=\"#e7ad55\" stroke-width=\"3.4\"/><ellipse cx=\"33\" cy=\"-84\" rx=\"2.2\" ry=\"2.45\" fill=\"#ffe5a4\" stroke=\"#9b652f\" stroke-width=\"0.65\"/><ellipse cx=\"36\" cy=\"-81\" rx=\"2.2\" ry=\"2.45\" fill=\"#ffe5a4\" stroke=\"#9b652f\" stroke-width=\"0.65\"/><ellipse cx=\"40\" cy=\"-78\" rx=\"2.2\" ry=\"2.45\" fill=\"#ffe5a4\" stroke=\"#9b652f\" stroke-width=\"0.65\"/><ellipse cx=\"44\" cy=\"-76\" rx=\"2.2\" ry=\"2.45\" fill=\"#ffe5a4\" stroke=\"#9b652f\" stroke-width=\"0.65\"/><ellipse cx=\"48\" cy=\"-75\" rx=\"2.2\" ry=\"2.45\" fill=\"#ffe5a4\" stroke=\"#9b652f\" stroke-width=\"0.65\"/><path d=\"M43-73 L48-77 L53-72 L49-64Z\" fill=\"#e7ad55\" stroke=\"#201c2c\" stroke-width=\"0.95\"/><path d=\"M45-72 L48-75 L51-72 L48.8-67Z\" fill=\"#baf4d8\"/><path d=\"M46-72 L49-73\" fill=\"none\" stroke=\"#ffe5a4\" stroke-width=\"1.05\"/></g><g transform=\"translate(-3 5)\"><path d=\"M28-88 Q41-72 54-76 L51-68 Q34-66 25-83Z\" fill=\"#d63f47\" stroke=\"#201c2c\" stroke-width=\"1.2\"/><path d=\"M27-79 Q12-71 5-63 L14-58 Q22-66 32-72Z\" fill=\"#d63f47\" stroke=\"#201c2c\" stroke-width=\"1.2\"/><path d=\"M12-66 L19-62 M34-75 L37-69\" fill=\"none\" stroke=\"#fff3da\" stroke-width=\"2.1\"/><ellipse cx=\"48\" cy=\"-68\" rx=\"4.3\" ry=\"4.3\" fill=\"#ffd966\" stroke=\"#201c2c\" stroke-width=\"1.1\"/><path d=\"M46.5-68.5 L49.5-67.5\" fill=\"none\" stroke=\"#7c4c1c\" stroke-width=\"1\"/></g><g data-part=\"head\"><desc>49 -84</desc><path d=\"M68-112 Q79-124 91-131 Q91-117 84-103Z\" fill=\"#ef993f\" stroke=\"#201c2c\" stroke-width=\"1.7\"/><path d=\"M77-113 Q82-121 87-125 L82-111Z\" fill=\"#bd7d76\"/><path d=\"M38-100 L37-109 L41-109 Q41-118 39-134 Q49-132 62-121 Q72-122 79-116 Q85-111 87-104 L89-98 Q91-96 96-94 Q98-90 93-86 Q89-80 80-78 Q71-72 61-73 L49-69 L51-74 L43-73 L46-78 L35-81 L40-84 L31-88 L38-89 L33-97Z\" fill=\"#ef993f\" stroke=\"#201c2c\" stroke-width=\"1.8\"/><path d=\"M39-132 Q50-128 57-119 L52-113 L45-114Z\" fill=\"#ef993f\"/><path d=\"M43-128 Q48-126 54-120 L49-118 L46-115Z\" fill=\"#c87c70\"/><path d=\"M42-130 Q49-130 56-122\" fill=\"none\" stroke=\"#ffdfa4\" stroke-width=\"1.15\"/><path d=\"M36-98 Q43-94 50-96 Q52-91 60-88 L54-88 Q65-81 75-83 L69-81 Q78-79 89-84 Q84-78 74-76 Q63-73 50-71 L52-75 L44-74 L46-79 L36-81 L40-85 L33-88 L39-90Z\" fill=\"#cb6b32\"/><path d=\"M72-91 Q80-95 85-93 L94-94 Q94-87 86-85 Q83-80 74-81 Q69-82 66-84 L71-84 L67-87Z\" fill=\"#ffdfa4\"/><path d=\"M55-116 Q62-117 67-110 L61-113 L63-108Z M65-119 Q72-117 74-111 L69-113Z M75-116 Q79-114 81-109 L77-111Z\" fill=\"#83432e\"/><path d=\"M39-103 Q47-103 56-97 L45-99 L50-96 Q44-96 39-98Z M37-93 Q46-92 54-91 Q47-88 41-89Z\" fill=\"#83432e\"/><path d=\"M58-104 Q64-112 76-106 Q74-99 68-97 Q62-96 58-104Z\" fill=\"#c6d979\" stroke=\"#201c2c\" stroke-width=\"1.35\"/><path d=\"M59-103 Q67-108 75-105 Q73-109 67-109 Q62-108 59-103Z\" fill=\"#201c2c\"/><path d=\"M68-106 Q72-108 73-104 Q73-101 70-99 Q68-101 68-106Z\" fill=\"#253029\"/><ellipse cx=\"70.8\" cy=\"-104.6\" rx=\"1.25\" ry=\"0.9\" fill=\"#fff9e6\"/><path d=\"M82-105 Q86-107 87-103 L87-100 Q83-99 82-105Z\" fill=\"#c6d979\" stroke=\"#201c2c\" stroke-width=\"0.9\"/><path d=\"M85-105 L86.6-103 L86-100.8 L84.9-102Z\" fill=\"#201c2c\"/><path d=\"M57-109 Q62-113 69-111\" fill=\"none\" stroke=\"#83432e\" stroke-width=\"1.3\"/><path d=\"M89-95 Q93-96 97-94 Q96-90 92-89 L89-92Z\" fill=\"#b76b68\" stroke=\"#201c2c\" stroke-width=\"0.9\"/><path d=\"M92-89 Q91-85 86-85 Q83-84 81-85\" fill=\"none\" stroke=\"#201c2c\" stroke-width=\"0.85\"/><path d=\"M82-88 Q91-89 103-92 M83-86 Q94-87 105-86 M82-84 Q93-83 100-80\" fill=\"none\" stroke=\"#fbe0ba\" stroke-width=\"0.7\"/><ellipse cx=\"78\" cy=\"-88\" rx=\"0.6\" ry=\"0.55\" fill=\"#8d7261\"/><ellipse cx=\"81\" cy=\"-89\" rx=\"0.6\" ry=\"0.55\" fill=\"#8d7261\"/><ellipse cx=\"79\" cy=\"-85\" rx=\"0.6\" ry=\"0.55\" fill=\"#8d7261\"/></g></g>",
  "<g stroke-linecap=\"round\" stroke-linejoin=\"round\"><g data-part=\"tail\"><desc>-52 -67</desc><use href=\"#paint-1-tail\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-1-tail\"><g data-part=\"tailtip\"><desc>-107 -94</desc><path d=\"M-112-92 Q-119-103-118-113 C-118-124-111-132-101-133 Q-95-134-93-129 Q-91-125-99-122 Q-109-116-106-106 Q-104-100-102-97 Q-100-91-105-89 Q-110-88-112-92Z\" fill=\"#cb7840\"/><path d=\"M-116-99 Q-113-102-106-103 L-105-109 Q-111-108-118-107Z\" fill=\"#713e30\"/><path d=\"M-118-112 Q-112-114-107-112 L-105-117 Q-108-119-115-119Z\" fill=\"#713e30\"/><path d=\"M-109-128 Q-101-135-96-131 Q-92-129-94-126 L-101-121 Q-104-125-109-125Z\" fill=\"#edac67\"/><path d=\"M-115-120 Q-110-130-102-130\" fill=\"none\" stroke=\"#edac67\" stroke-width=\"1.05\"/></g><path d=\"M-49-74 C-64-72-82-64-96-77 Q-101-83-102-95 Q-103-100-107-100 Q-113-100-113-94 C-111-73-100-62-87-59 Q-68-54-49-61Z\" fill=\"#cb7840\"/><path d=\"M-102-82 Q-108-83-111-80 L-108-75 Q-105-78-98-77Z M-95-74 Q-99-72-100-68 L-94-65 Q-93-69-90-71Z M-80-68 Q-83-63-82-59 L-75-59 Q-78-65-75-67Z M-65-69 Q-65-63-61-61 L-55-62 Q-60-66-58-70Z\" fill=\"#713e30\"/><path d=\"M-100-78 Q-87-65-73-67\" fill=\"none\" stroke=\"#edac67\" stroke-width=\"1.15\"/></g></g><g data-part=\"hindF\"><desc>-43 -63</desc><use href=\"#paint-1-hindF\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-1-hindF\"><g data-part=\"hindFk\"><desc>-54 -34</desc><g transform=\"translate(-54 -34)\"><path d=\"M-6-5 Q3-10 7-3 Q10 3 5 8 L-17 20 L-14 25 Q-8 26 -4 29 Q-1 34 -10 34 L-20 34 Q-25 33 -26 26 L-28 19 Q-29 16 -24 12Z\" fill=\"#794031\"/><path d=\"M-6 1 Q-8 11 -26 17 L-23 26 Q-22 32 -17 34 L-20 34 Q-26 33 -27 25 L-28 18 Q-29 16 -22 10Z\" fill=\"#814a3e\"/><path d=\"M-18 25 Q-10 25 -5 29 L-5 31 Q-11 31 -16 33Z\" fill=\"#a65835\"/><path d=\"M-10 28 Q-7 30 -7 33 M-15 29 Q-12 31 -13 33\" fill=\"none\" stroke=\"#814a3e\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(-43 -63)\"><g transform=\"matrix(1 0 -0.2500 0.9062 0 0)\"><path d=\"M-13-11 Q2-18 14-8 Q22-1 18 12 Q17 18 9 25 L4 33 Q2 38-5 37 Q-11 36-9 30 L-6 20 Q-18 16-20 5 Q-21-4-13-11Z\" fill=\"#794031\"/><path d=\"M14 9 Q11 22 0 27 L-3 35 Q-5 39-9 34 L-5 21 Q4 17 14 9Z\" fill=\"#814a3e\"/><path d=\"M-16 1 Q-5 9 8 6 Q-1 12-12 7Z M-13 11 Q-6 15 3 13 Q-1 18-6 18Z\" fill=\"#713e30\"/></g></g></g></g><g data-part=\"frontF\"><desc>41 -66</desc><use href=\"#paint-1-frontF\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-1-frontF\"><g data-part=\"frontFk\"><desc>43 -34</desc><g transform=\"translate(43 -34)\"><path d=\"M-6-5 Q2-9 7-3 Q8 8 15 22 Q17 26 23 26 Q30 27 29 31 Q26 35 15 34 Q9 34 6 29 L-5 8 Q-8 2-6-5Z\" fill=\"#794031\"/><path d=\"M-5 2 Q-2 14 9 28 Q13 33 19 34 L14 34 Q8 34 6 28 L-6 8Z\" fill=\"#814a3e\"/><path d=\"M13 24 Q17 26 24 27 Q28 28 28 31 Q22 31 19 32 L13 32Z\" fill=\"#a65835\"/><path d=\"M24 29 Q27 30 26 33 M19 30 Q21 31 21 34\" fill=\"none\" stroke=\"#814a3e\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(41 -66)\"><g transform=\"matrix(1 0 0.1562 1.0000 0 0)\"><path d=\"M-7-10 Q2-15 12-7 Q14 2 8 14 Q4 22 5 31 Q5 38-2 39 Q-10 39-11 31 L-11 19 Q-12 8-7-10Z\" fill=\"#794031\"/><path d=\"M-9 1 Q-4 9-5 18 Q-8 28-4 37 Q-11 38-11 29 L-11 13Z\" fill=\"#814a3e\"/><path d=\"M-10 12 Q-5 17 6 14 L4 18 Q-2 20-10 18Z M-10 23 Q-4 25 4 21 L4 25 Q-2 29-10 27Z\" fill=\"#713e30\"/></g></g></g></g><g data-part=\"hindN\"><desc>-37 -64</desc><use href=\"#paint-1-hindN\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-1-hindN\"><g data-part=\"hindNk\"><desc>-36 -34</desc><g transform=\"translate(-36 -34)\"><path d=\"M-6-5 Q3-10 7-3 Q10 3 5 8 L-14 20 L-11 25 Q-5 26 -1 29 Q2 34 -7 34 L-17 34 Q-22 33 -23 26 L-25 19 Q-26 16 -21 12Z\" fill=\"#cb7840\"/><path d=\"M-6 1 Q-8 11 -23 17 L-20 26 Q-19 32 -14 34 L-17 34 Q-23 33 -24 25 L-25 18 Q-26 16 -19 10Z\" fill=\"#a65835\"/><path d=\"M-15 25 Q-7 25 -2 29 L-2 31 Q-8 31 -13 33Z\" fill=\"#edac67\"/><path d=\"M-7 28 Q-4 30 -4 33 M-12 29 Q-9 31 -10 33\" fill=\"none\" stroke=\"#a65835\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(-37 -64)\"><g transform=\"matrix(1 0 0.1250 0.9375 0 0)\"><path d=\"M-13-11 Q2-18 14-8 Q22-1 18 12 Q17 18 9 25 L4 33 Q2 38-5 37 Q-11 36-9 30 L-6 20 Q-18 16-20 5 Q-21-4-13-11Z\" fill=\"#cb7840\"/><path d=\"M14 9 Q11 22 0 27 L-3 35 Q-5 39-9 34 L-5 21 Q4 17 14 9Z\" fill=\"#a65835\"/><path d=\"M-16 1 Q-5 9 8 6 Q-1 12-12 7Z M-13 11 Q-6 15 3 13 Q-1 18-6 18Z\" fill=\"#713e30\"/></g></g></g></g><g data-part=\"frontN\"><desc>34 -67</desc><use href=\"#paint-1-frontN\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-1-frontN\"><g data-part=\"frontNk\"><desc>31 -34</desc><g transform=\"translate(31 -34)\"><path d=\"M-6-5 Q2-9 7-3 Q8 8 17 22 Q19 26 25 26 Q32 27 31 31 Q28 35 17 34 Q11 34 8 29 L-5 8 Q-8 2-6-5Z\" fill=\"#cb7840\"/><path d=\"M-5 2 Q-2 14 11 28 Q15 33 21 34 L16 34 Q10 34 8 28 L-6 8Z\" fill=\"#a65835\"/><path d=\"M15 24 Q19 26 26 27 Q30 28 30 31 Q24 31 21 32 L15 32Z\" fill=\"#edac67\"/><path d=\"M26 29 Q29 30 28 33 M21 30 Q23 31 23 34\" fill=\"none\" stroke=\"#a65835\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(34 -67)\"><g transform=\"matrix(1 0 0.0000 1.0312 0 0)\"><path d=\"M-7-10 Q2-15 12-7 Q14 2 8 14 Q4 22 5 31 Q5 38-2 39 Q-10 39-11 31 L-11 19 Q-12 8-7-10Z\" fill=\"#cb7840\"/><path d=\"M-9 1 Q-4 9-5 18 Q-8 28-4 37 Q-11 38-11 29 L-11 13Z\" fill=\"#a65835\"/><path d=\"M-10 12 Q-5 17 6 14 L4 18 Q-2 20-10 18Z M-10 23 Q-4 25 4 21 L4 25 Q-2 29-10 27Z\" fill=\"#713e30\"/></g></g></g></g><path d=\"M-62-68 Q-59-84-45-90 Q-29-97-7-89 C10-84 27-82 41-94 L54-96 Q65-78 56-61 Q49-45 30-41 Q19-40 8-45 Q-1-49-14-45 Q-35-37-51-43 Q-69-50-62-68Z\" fill=\"#cb7840\" stroke=\"#201c2c\" stroke-width=\"2.0\"/><path d=\"M-60-62 Q-49-47-28-50 Q-11-56 3-52 Q17-48 26-49 Q42-53 53-73 Q57-74 58-67 Q53-50 38-44 Q21-36 9-45 Q-4-51-20-44 Q-42-37-56-47 Q-62-52-60-62Z\" fill=\"#a65835\"/><path d=\"M-58-76 Q-48-89-36-90 Q-23-92-10-87 Q-27-90-36-87 L-33-86 Q-47-86-58-76Z\" fill=\"#edac67\"/><path d=\"M-47-88 Q-48-79-38-68 Q-50-74-53-83Z M-35-91 Q-37-81-23-67 Q-39-74-42-89Z M-23-91 Q-14-81-4-78 Q-16-78-30-89Z M-3-87 Q3-75 17-68 Q7-68-3-77 Q2-67 9-63 Q-6-66-14-88Z M15-83 Q21-74 29-74 Q25-70 17-74 L8-83Z\" fill=\"#713e30\"/><path d=\"M-39-58 Q-31-60-22-65 Q-28-58-36-56Z M-17-55 Q-12-61-5-62 Q-8-57-14-55Z\" fill=\"#a65835\"/><path d=\"M-44-88 Q-27-99-2-90 Q19-80 42-94 L52-79 Q52-56 33-39 Q14-37 0-45 L-14-41 Q-32-41-49-34 Q-46-42-48-48 L-62-41 Q-58-53-61-63 Q-57-80-44-88Z\" fill=\"#363447\" stroke=\"#201c2c\" stroke-width=\"1.8\"/><path d=\"M-58-55 Q-45-74-38-78 Q-47-59-44-49 Q-34-73-18-75 Q-34-56-30-45 L-48-35 L-48-49 L-60-42Z\" fill=\"#202635\"/><path d=\"M-47-81 Q-31-95-9-87 Q-28-91-41-79 L-33-82 Q-43-78-48-73Z\" fill=\"#6a617c\"/><path d=\"M3-84 L21-88 L39-86 L28-55 L17-47 L9-62Z\" fill=\"#221f30\"/><path d=\"M37-95 L16-85 L23-73 L13-71 L18-50 L40-74 L52-87Z\" fill=\"#504757\" stroke=\"#201c2c\" stroke-width=\"1.05\"/><path d=\"M20-84 L27-74 L17-71 M-39-50 Q-44-47-46-41\" fill=\"none\" stroke=\"#827183\" stroke-width=\"0.95\"/><path d=\"M44-91 L32-84 L30-72 L38-65 L45-78Z\" fill=\"#9a623e\"/><ellipse cx=\"26\" cy=\"-61\" rx=\"1.45\" ry=\"1.45\" fill=\"#cf995b\"/><ellipse cx=\"20\" cy=\"-50\" rx=\"1.2\" ry=\"1.2\" fill=\"#cf995b\"/><g data-part=\"head\"><desc>49 -84</desc><path d=\"M68-112 Q79-124 91-131 Q91-117 84-103Z\" fill=\"#cb7840\" stroke=\"#201c2c\" stroke-width=\"1.7\"/><path d=\"M77-113 Q82-121 87-125 L82-111Z\" fill=\"#bd7d76\"/><path d=\"M38-100 L37-109 L41-109 Q41-118 39-134 Q49-132 62-121 Q72-122 79-116 Q85-111 87-104 L89-98 Q91-96 96-94 Q98-90 93-86 Q89-80 80-78 Q71-72 61-73 L49-69 L51-74 L43-73 L46-78 L35-81 L40-84 L31-88 L38-89 L33-97Z\" fill=\"#cb7840\" stroke=\"#201c2c\" stroke-width=\"1.8\"/><path d=\"M39-132 Q50-128 57-119 L52-113 L45-114Z\" fill=\"#cb7840\"/><path d=\"M43-128 Q48-126 54-120 L49-118 L46-115Z\" fill=\"#c87c70\"/><path d=\"M42-130 Q49-130 56-122\" fill=\"none\" stroke=\"#ffe0a6\" stroke-width=\"1.15\"/><path d=\"M36-98 Q43-94 50-96 Q52-91 60-88 L54-88 Q65-81 75-83 L69-81 Q78-79 89-84 Q84-78 74-76 Q63-73 50-71 L52-75 L44-74 L46-79 L36-81 L40-85 L33-88 L39-90Z\" fill=\"#a65835\"/><path d=\"M72-91 Q80-95 85-93 L94-94 Q94-87 86-85 Q83-80 74-81 Q69-82 66-84 L71-84 L67-87Z\" fill=\"#ffe0a6\"/><path d=\"M55-116 Q62-117 67-110 L61-113 L63-108Z M65-119 Q72-117 74-111 L69-113Z M75-116 Q79-114 81-109 L77-111Z\" fill=\"#713e30\"/><path d=\"M39-103 Q47-103 56-97 L45-99 L50-96 Q44-96 39-98Z M37-93 Q46-92 54-91 Q47-88 41-89Z\" fill=\"#713e30\"/><path d=\"M58-104 Q64-112 76-106 Q74-99 68-97 Q62-96 58-104Z\" fill=\"#a8bc69\" stroke=\"#201c2c\" stroke-width=\"1.35\"/><path d=\"M59-103 Q67-108 75-105 Q73-109 67-109 Q62-108 59-103Z\" fill=\"#201c2c\"/><path d=\"M68-106 Q72-108 73-104 Q73-101 70-99 Q68-101 68-106Z\" fill=\"#253029\"/><ellipse cx=\"70.8\" cy=\"-104.6\" rx=\"1.25\" ry=\"0.9\" fill=\"#fff9e6\"/><path d=\"M82-105 Q86-107 87-103 L87-100 Q83-99 82-105Z\" fill=\"#a8bc69\" stroke=\"#201c2c\" stroke-width=\"0.9\"/><path d=\"M85-105 L86.6-103 L86-100.8 L84.9-102Z\" fill=\"#201c2c\"/><path d=\"M57-109 Q62-113 69-111\" fill=\"none\" stroke=\"#713e30\" stroke-width=\"1.3\"/><path d=\"M89-95 Q93-96 97-94 Q96-90 92-89 L89-92Z\" fill=\"#b76b68\" stroke=\"#201c2c\" stroke-width=\"0.9\"/><path d=\"M92-89 Q91-85 86-85 Q83-84 81-85\" fill=\"none\" stroke=\"#201c2c\" stroke-width=\"0.85\"/><path d=\"M82-88 Q91-89 103-92 M83-86 Q94-87 105-86 M82-84 Q93-83 100-80\" fill=\"none\" stroke=\"#fbe0ba\" stroke-width=\"0.7\"/><ellipse cx=\"78\" cy=\"-88\" rx=\"0.6\" ry=\"0.55\" fill=\"#8d7261\"/><ellipse cx=\"81\" cy=\"-89\" rx=\"0.6\" ry=\"0.55\" fill=\"#8d7261\"/><ellipse cx=\"79\" cy=\"-85\" rx=\"0.6\" ry=\"0.55\" fill=\"#8d7261\"/><path d=\"M35-109 Q32-122 40-131 Q48-142 62-140 Q76-140 82-129 Q88-121 88-112 L80-109 L58-110 L37-103Z\" fill=\"#292b38\" stroke=\"#201c2c\" stroke-width=\"1.9\"/><path d=\"M39-121 Q42-134 54-137 Q66-140 76-131 Q60-138 48-126Z\" fill=\"#525066\"/><path d=\"M35-115 Q49-123 66-122 Q80-122 88-117 L89-109 Q70-115 54-110 L37-102 Q34-106 35-115Z\" fill=\"#393949\" stroke=\"#201c2c\" stroke-width=\"1.3\"/><path d=\"M39 -114 l1.6 5.2\" fill=\"none\" stroke=\"#5d5869\" stroke-width=\"0.85\"/><path d=\"M44 -116 l1.6 5.2\" fill=\"none\" stroke=\"#5d5869\" stroke-width=\"0.85\"/><path d=\"M49 -118 l1.6 5.2\" fill=\"none\" stroke=\"#5d5869\" stroke-width=\"0.85\"/><path d=\"M54 -120 l1.6 5.2\" fill=\"none\" stroke=\"#5d5869\" stroke-width=\"0.85\"/><path d=\"M60 -120 l1.6 5.2\" fill=\"none\" stroke=\"#5d5869\" stroke-width=\"0.85\"/><path d=\"M66 -121 l1.6 5.2\" fill=\"none\" stroke=\"#5d5869\" stroke-width=\"0.85\"/><path d=\"M72 -120 l1.6 5.2\" fill=\"none\" stroke=\"#5d5869\" stroke-width=\"0.85\"/><path d=\"M78 -119 l1.6 5.2\" fill=\"none\" stroke=\"#5d5869\" stroke-width=\"0.85\"/><path d=\"M84 -117 l1.6 5.2\" fill=\"none\" stroke=\"#5d5869\" stroke-width=\"0.85\"/><path d=\"M41-99 L60-103 M73-103 Q78-107 81-105\" fill=\"none\" stroke=\"#e8ad60\" stroke-width=\"1.9\"/><ellipse cx=\"68\" cy=\"-102\" rx=\"9.5\" ry=\"9\" fill=\"#322c38\" stroke=\"#efbf73\" stroke-width=\"1.7\"/><ellipse cx=\"85.4\" cy=\"-104\" rx=\"5.3\" ry=\"7.1\" fill=\"#302e39\" stroke=\"#e6ac64\" stroke-width=\"1.35\"/><path d=\"M60-104 Q64-111 72-108 L64-104Z M82-105 Q84-110 88-109 L83-105Z\" fill=\"#758394\"/><path d=\"M62-97 Q65-93 69-94\" fill=\"none\" stroke=\"#855e4c\" stroke-width=\"0.7\"/><path d=\"M38-127 Q52-136 74-129 L76-123 Q52-130 37-121Z\" fill=\"#fff3dc\" stroke=\"#201c2c\" stroke-width=\"1.3\"/><path d=\"M40-128 Q47-146 65-145 Q73-143 73-129 Q56-135 40-128Z\" fill=\"#cf3c46\" stroke=\"#201c2c\" stroke-width=\"1.5\"/><ellipse cx=\"68\" cy=\"-144\" rx=\"5.2\" ry=\"5.2\" fill=\"#fff5e2\" stroke=\"#201c2c\" stroke-width=\"1.2\"/><path d=\"M44-126 L50-130 M46-129 L52-125\" fill=\"none\" stroke=\"#62c79f\" stroke-width=\"1.7\"/><ellipse cx=\"48\" cy=\"-127\" rx=\"1.5\" ry=\"1.5\" fill=\"#ffd269\"/></g></g>",
  "<g stroke-linecap=\"round\" stroke-linejoin=\"round\"><g data-part=\"tail\"><desc>-52 -67</desc><use href=\"#paint-2-tail\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-2-tail\"><g data-part=\"tailtip\"><desc>-107 -94</desc><path d=\"M-112-92 Q-119-103-118-113 C-118-124-111-132-101-133 Q-95-134-93-129 Q-91-125-99-122 Q-109-116-106-106 Q-104-100-102-97 Q-100-91-105-89 Q-110-88-112-92Z\" fill=\"#e79b5a\"/><path d=\"M-116-99 Q-113-102-106-103 L-105-109 Q-111-108-118-107Z\" fill=\"#925137\"/><path d=\"M-118-112 Q-112-114-107-112 L-105-117 Q-108-119-115-119Z\" fill=\"#925137\"/><path d=\"M-109-128 Q-101-135-96-131 Q-92-129-94-126 L-101-121 Q-104-125-109-125Z\" fill=\"#ffc889\"/><path d=\"M-115-120 Q-110-130-102-130\" fill=\"none\" stroke=\"#ffc889\" stroke-width=\"1.05\"/></g><path d=\"M-49-74 C-64-72-82-64-96-77 Q-101-83-102-95 Q-103-100-107-100 Q-113-100-113-94 C-111-73-100-62-87-59 Q-68-54-49-61Z\" fill=\"#e79b5a\"/><path d=\"M-102-82 Q-108-83-111-80 L-108-75 Q-105-78-98-77Z M-95-74 Q-99-72-100-68 L-94-65 Q-93-69-90-71Z M-80-68 Q-83-63-82-59 L-75-59 Q-78-65-75-67Z M-65-69 Q-65-63-61-61 L-55-62 Q-60-66-58-70Z\" fill=\"#925137\"/><path d=\"M-100-78 Q-87-65-73-67\" fill=\"none\" stroke=\"#ffc889\" stroke-width=\"1.15\"/></g></g><g data-part=\"hindF\"><desc>-43 -63</desc><use href=\"#paint-2-hindF\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-2-hindF\"><g data-part=\"hindFk\"><desc>-54 -34</desc><g transform=\"translate(-54 -34)\"><path d=\"M-6-5 Q3-10 7-3 Q10 3 5 8 L-17 20 L-14 25 Q-8 26 -4 29 Q-1 34 -10 34 L-20 34 Q-25 33 -26 26 L-28 19 Q-29 16 -24 12Z\" fill=\"#ae8e91\"/><path d=\"M-6 1 Q-8 11 -26 17 L-23 26 Q-22 32 -17 34 L-20 34 Q-26 33 -27 25 L-28 18 Q-29 16 -22 10Z\" fill=\"#9b6865\"/><path d=\"M-18 25 Q-10 25 -5 29 L-5 31 Q-11 31 -16 33Z\" fill=\"#fff4db\"/><path d=\"M-10 28 Q-7 30 -7 33 M-15 29 Q-12 31 -13 33\" fill=\"none\" stroke=\"#9b6865\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(-43 -63)\"><g transform=\"matrix(1 0 -0.2500 0.9062 0 0)\"><path d=\"M-13-11 Q2-18 14-8 Q22-1 18 12 Q17 18 9 25 L4 33 Q2 38-5 37 Q-11 36-9 30 L-6 20 Q-18 16-20 5 Q-21-4-13-11Z\" fill=\"#ae8e91\"/><path d=\"M14 9 Q11 22 0 27 L-3 35 Q-5 39-9 34 L-5 21 Q4 17 14 9Z\" fill=\"#9b6865\"/></g></g></g></g><g data-part=\"frontF\"><desc>41 -66</desc><use href=\"#paint-2-frontF\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-2-frontF\"><g data-part=\"frontFk\"><desc>43 -34</desc><g transform=\"translate(43 -34)\"><path d=\"M-6-5 Q2-9 7-3 Q8 8 15 22 Q17 26 23 26 Q30 27 29 31 Q26 35 15 34 Q9 34 6 29 L-5 8 Q-8 2-6-5Z\" fill=\"#ae8e91\"/><path d=\"M-5 2 Q-2 14 9 28 Q13 33 19 34 L14 34 Q8 34 6 28 L-6 8Z\" fill=\"#9b6865\"/><path d=\"M13 24 Q17 26 24 27 Q28 28 28 31 Q22 31 19 32 L13 32Z\" fill=\"#fff4db\"/><path d=\"M24 29 Q27 30 26 33 M19 30 Q21 31 21 34\" fill=\"none\" stroke=\"#9b6865\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(41 -66)\"><g transform=\"matrix(1 0 0.1562 1.0000 0 0)\"><path d=\"M-7-10 Q2-15 12-7 Q14 2 8 14 Q4 22 5 31 Q5 38-2 39 Q-10 39-11 31 L-11 19 Q-12 8-7-10Z\" fill=\"#ae8e91\"/><path d=\"M-9 1 Q-4 9-5 18 Q-8 28-4 37 Q-11 38-11 29 L-11 13Z\" fill=\"#9b6865\"/><path d=\"M6 4 Q14 8 8 15 L5 20 Q8 12 3 12Z\" fill=\"#9b6865\"/></g></g></g></g><g data-part=\"hindN\"><desc>-37 -64</desc><use href=\"#paint-2-hindN\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-2-hindN\"><g data-part=\"hindNk\"><desc>-36 -34</desc><g transform=\"translate(-36 -34)\"><path d=\"M-6-5 Q3-10 7-3 Q10 3 5 8 L-14 20 L-11 25 Q-5 26 -1 29 Q2 34 -7 34 L-17 34 Q-22 33 -23 26 L-25 19 Q-26 16 -21 12Z\" fill=\"#f7dfbb\"/><path d=\"M-6 1 Q-8 11 -23 17 L-20 26 Q-19 32 -14 34 L-17 34 Q-23 33 -24 25 L-25 18 Q-26 16 -19 10Z\" fill=\"#dabcaa\"/><path d=\"M-15 25 Q-7 25 -2 29 L-2 31 Q-8 31 -13 33Z\" fill=\"#fff4db\"/><path d=\"M-7 28 Q-4 30 -4 33 M-12 29 Q-9 31 -10 33\" fill=\"none\" stroke=\"#dabcaa\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(-37 -64)\"><g transform=\"matrix(1 0 0.1250 0.9375 0 0)\"><path d=\"M-13-11 Q2-18 14-8 Q22-1 18 12 Q17 18 9 25 L4 33 Q2 38-5 37 Q-11 36-9 30 L-6 20 Q-18 16-20 5 Q-21-4-13-11Z\" fill=\"#f7dfbb\"/><path d=\"M14 9 Q11 22 0 27 L-3 35 Q-5 39-9 34 L-5 21 Q4 17 14 9Z\" fill=\"#dabcaa\"/></g></g></g></g><g data-part=\"frontN\"><desc>34 -67</desc><use href=\"#paint-2-frontN\" stroke=\"#201c2c\" stroke-width=\"2.15\" /><g id=\"paint-2-frontN\"><g data-part=\"frontNk\"><desc>31 -34</desc><g transform=\"translate(31 -34)\"><path d=\"M-6-5 Q2-9 7-3 Q8 8 17 22 Q19 26 25 26 Q32 27 31 31 Q28 35 17 34 Q11 34 8 29 L-5 8 Q-8 2-6-5Z\" fill=\"#f7dfbb\"/><path d=\"M-5 2 Q-2 14 11 28 Q15 33 21 34 L16 34 Q10 34 8 28 L-6 8Z\" fill=\"#dabcaa\"/><path d=\"M15 24 Q19 26 26 27 Q30 28 30 31 Q24 31 21 32 L15 32Z\" fill=\"#fff4db\"/><path d=\"M26 29 Q29 30 28 33 M21 30 Q23 31 23 34\" fill=\"none\" stroke=\"#dabcaa\" stroke-width=\"0.8\"/></g></g><g transform=\"translate(34 -67)\"><g transform=\"matrix(1 0 0.0000 1.0312 0 0)\"><path d=\"M-7-10 Q2-15 12-7 Q14 2 8 14 Q4 22 5 31 Q5 38-2 39 Q-10 39-11 31 L-11 19 Q-12 8-7-10Z\" fill=\"#f7dfbb\"/><path d=\"M-9 1 Q-4 9-5 18 Q-8 28-4 37 Q-11 38-11 29 L-11 13Z\" fill=\"#dabcaa\"/><path d=\"M6 4 Q14 8 8 15 L5 20 Q8 12 3 12Z\" fill=\"#dabcaa\"/></g></g></g></g><path d=\"M-62-68 Q-59-84-45-90 Q-29-97-7-89 C10-84 27-82 41-94 L54-96 Q65-78 56-61 Q49-45 30-41 Q19-40 8-45 Q-1-49-14-45 Q-35-37-51-43 Q-69-50-62-68Z\" fill=\"#f7dfbb\" stroke=\"#201c2c\" stroke-width=\"2.0\"/><path d=\"M-60-62 Q-49-47-28-50 Q-11-56 3-52 Q17-48 26-49 Q42-53 53-73 Q57-74 58-67 Q53-50 38-44 Q21-36 9-45 Q-4-51-20-44 Q-42-37-56-47 Q-62-52-60-62Z\" fill=\"#dabcaa\"/><path d=\"M-58-76 Q-48-89-36-90 Q-23-92-10-87 Q-27-90-36-87 L-33-86 Q-47-86-58-76Z\" fill=\"#ffeace\"/><path d=\"M-61-66 Q-60-85-42-90 Q-23-96-7-88 Q5-84 16-83 Q8-76 7-68 L2-71 Q0-62-7-57 L-5-69 Q-11-63-17-63 Q-17-72-28-69 Q-42-65-49-72 Q-54-74-61-66Z\" fill=\"#d08a56\"/><path d=\"M-43-89 Q-46-78-36-71 Q-48-74-50-85Z M-26-90 Q-23-84-16-79 Q-25-80-33-89Z M-10-86 Q-7-80 1-77 Q-7-76-16-86Z\" fill=\"#9a5138\"/><path d=\"M-53-84 Q-42-94-29-91\" fill=\"none\" stroke=\"#ffce8c\" stroke-width=\"1.35\"/><g data-part=\"head\"><desc>49 -84</desc><path d=\"M68-112 Q79-124 91-131 Q91-117 84-103Z\" fill=\"#d58c54\" stroke=\"#201c2c\" stroke-width=\"1.7\"/><path d=\"M77-113 Q82-121 87-125 L82-111Z\" fill=\"#bd7d76\"/><ellipse cx=\"84\" cy=\"-106\" rx=\"7.4\" ry=\"11.5\" fill=\"#aa3035\" stroke=\"#201c2c\" stroke-width=\"1.4\"/><path d=\"M38-100 L37-109 L41-109 Q41-118 39-134 Q49-132 62-121 Q72-122 79-116 Q85-111 87-104 L89-98 Q91-96 96-94 Q98-90 93-86 Q89-80 80-78 Q71-72 61-73 L49-69 L51-74 L43-73 L46-78 L35-81 L40-84 L31-88 L38-89 L33-97Z\" fill=\"#f7dfbb\" stroke=\"#201c2c\" stroke-width=\"1.8\"/><path d=\"M39-132 Q50-128 57-119 L52-113 L45-114Z\" fill=\"#d58c54\"/><path d=\"M43-128 Q48-126 54-120 L49-118 L46-115Z\" fill=\"#c87c70\"/><path d=\"M42-130 Q49-130 56-122\" fill=\"none\" stroke=\"#fff4db\" stroke-width=\"1.15\"/><path d=\"M41-132 Q50-130 62-121 Q73-122 80-115 Q84-111 86-105 L79-108 Q76-106 74-103 Q70-109 63-111 Q55-108 51-108 L48-111 L42-109Z\" fill=\"#d58c54\"/><path d=\"M36-98 Q43-94 50-96 Q52-91 60-88 L54-88 Q65-81 75-83 L69-81 Q78-79 89-84 Q84-78 74-76 Q63-73 50-71 L52-75 L44-74 L46-79 L36-81 L40-85 L33-88 L39-90Z\" fill=\"#dabcaa\"/><path d=\"M72-91 Q80-95 85-93 L94-94 Q94-87 86-85 Q83-80 74-81 Q69-82 66-84 L71-84 L67-87Z\" fill=\"#fff4db\"/><path d=\"M55-116 Q62-117 67-110 L61-113 L63-108Z M65-119 Q72-117 74-111 L69-113Z M75-116 Q79-114 81-109 L77-111Z\" fill=\"#a45e39\"/><path d=\"M58-104 Q64-112 76-106 Q74-99 68-97 Q62-96 58-104Z\" fill=\"#9bd0a2\" stroke=\"#201c2c\" stroke-width=\"1.35\"/><path d=\"M59-103 Q67-108 75-105 Q73-109 67-109 Q62-108 59-103Z\" fill=\"#201c2c\"/><path d=\"M68-106 Q72-108 73-104 Q73-101 70-99 Q68-101 68-106Z\" fill=\"#253029\"/><ellipse cx=\"70.8\" cy=\"-104.6\" rx=\"1.25\" ry=\"0.9\" fill=\"#fff9e6\"/><path d=\"M82-105 Q86-107 87-103 L87-100 Q83-99 82-105Z\" fill=\"#9bd0a2\" stroke=\"#201c2c\" stroke-width=\"0.9\"/><path d=\"M85-105 L86.6-103 L86-100.8 L84.9-102Z\" fill=\"#201c2c\"/><path d=\"M57-109 Q62-113 69-111\" fill=\"none\" stroke=\"#a45e39\" stroke-width=\"1.3\"/><path d=\"M89-95 Q93-96 97-94 Q96-90 92-89 L89-92Z\" fill=\"#b76b68\" stroke=\"#201c2c\" stroke-width=\"0.9\"/><path d=\"M92-89 Q91-85 86-85 Q83-84 81-85\" fill=\"none\" stroke=\"#201c2c\" stroke-width=\"0.85\"/><path d=\"M82-88 Q91-89 103-92 M83-86 Q94-87 105-86 M82-84 Q93-83 100-80\" fill=\"none\" stroke=\"#fbe0ba\" stroke-width=\"0.7\"/><ellipse cx=\"78\" cy=\"-88\" rx=\"0.6\" ry=\"0.55\" fill=\"#8d7261\"/><ellipse cx=\"81\" cy=\"-89\" rx=\"0.6\" ry=\"0.55\" fill=\"#8d7261\"/><ellipse cx=\"79\" cy=\"-85\" rx=\"0.6\" ry=\"0.55\" fill=\"#8d7261\"/><path d=\"M47-100 Q37-118 49-128 Q59-138 73-133 Q82-130 85-119 L82-116 Q78-127 68-128 Q54-131 48-118 Q46-110 51-103Z\" fill=\"#d73e41\" stroke=\"#201c2c\" stroke-width=\"1.7\"/><path d=\"M47-122 Q55-135 68-132\" fill=\"none\" stroke=\"#ff997c\" stroke-width=\"1.45\"/><path d=\"M48-116 Q53-119 56-115 L56-108 L49-105Z\" fill=\"#783441\" stroke=\"#201c2c\" stroke-width=\"1.05\"/><ellipse cx=\"49\" cy=\"-99\" rx=\"10.5\" ry=\"13.5\" fill=\"#602b36\" stroke=\"#201c2c\" stroke-width=\"1.5\"/><ellipse cx=\"47\" cy=\"-100\" rx=\"8.8\" ry=\"12\" fill=\"#db4247\" stroke=\"#87303b\" stroke-width=\"1.05\"/><path d=\"M41-99 Q40-108 46-111 Q50-113 53-108 Q46-110 43-102Z\" fill=\"#ff7867\"/><path d=\"M46-91 Q51-92 53-100 L54-98 Q53-89 46-90Z\" fill=\"#9b3040\"/><path d=\"M52-129 L48-145 M52-145 L58-139 M48-139 L43-141 M66-131 L71-147 M70-147 L76-141 M68-140 L63-143\" fill=\"none\" stroke=\"#dca05c\" stroke-width=\"2.6\"/><path d=\"M52-129 L48-145 M66-131 L71-147\" fill=\"none\" stroke=\"#ffe2a8\" stroke-width=\"0.9\"/><path d=\"M43-112 L51-116 L49-109Z\" fill=\"#4fae8b\" stroke=\"#201c2c\" stroke-width=\"0.85\"/><ellipse cx=\"47\" cy=\"-113\" rx=\"1.4\" ry=\"1.4\" fill=\"#ffd16b\"/></g></g>"
];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const mod = (v, n) => ((v % n) + n) % n;
function poly(c, points, fill, edge, width=1) {
  c.beginPath(); c.moveTo(points[0], points[1]);
  for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.closePath();
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
}
function line(c,x1,y1,x2,y2,color,w=1) {
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function oval(c,x,y,rx,ry,color) {
  if(rx<=0||ry<=0)return;
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=color;c.fill();
}
function gradient(c,y1,y2,colors){
  const g=c.createLinearGradient(0,y1,0,y2);for(const [a,b] of colors)g.addColorStop(a,b);return g;
}
function glow(c,x,y,rx,ry,inner,outer){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,inner);g.addColorStop(1,outer);
  box(c,-1,-1,2,2,g);c.restore();
}
function noise(seed) {
  let n=(seed>>>0)||1;
  return () => {n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
function lettering(c,text,x,y,size,color,align='center',weight=600){
  c.font=weight+' '+size+'px "Microsoft YaHei UI","PingFang SC",sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(text,x,y);
}
function panel(c,x,y,w,h,fill,stroke,r=3){
  c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}
}
function compileCat(xml){
  const doc=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+xml+'</svg>','image/svg+xml');
  const ids=new Map(Array.from(doc.querySelectorAll('[id]'),n=>[n.id,n]));
  function compile(el) {
    const attr=k=>el.getAttribute(k);
    if(el.tagName==='use'){
      const ref=ids.get(attr('href').slice(1));
      const paint=compile(ref),ink=attr('stroke'),width=Number(attr('stroke-width'));
      return (c,pose)=>paint(c,pose,ink,width);
    }
    if(el.tagName==='path'||el.tagName==='ellipse'){
      const path=new Path2D(el.tagName==='path'?attr('d'):undefined);
      if(el.tagName==='ellipse')path.ellipse(+attr('cx'),+attr('cy'),+attr('rx'),+attr('ry'),0,0,TAU);
      const fill=attr('fill'),edge=attr('stroke'),w=+attr('stroke-width')||1;
      return (c,pose,outer,outerWidth)=>{
        if(fill&&fill!=='none'){c.fillStyle=fill;c.fill(path);}
        if(edge||outer){c.strokeStyle=edge||outer;c.lineWidth=edge?w:outerWidth;c.stroke(path);}
      };
    }
    const inner=Array.from(el.children).filter(n=>n.tagName!=='desc').map(compile);
    const pivotNode=el.querySelector(':scope > desc'),pivot=pivotNode?pivotNode.textContent.split(' ').map(Number):null;
    const part=attr('data-part'),transform=attr('transform'),m=transform?transform.match(/-?(?:\d*\.)?\d+/g).map(Number):null;
    return (c,pose,outer=null,outerWidth=0)=>{
      const saved=!!m||!!pivot;
      if(saved)c.save();
      if(m){if(transform.startsWith('matrix'))c.transform(...m);else c.translate(m[0],m[1]||0);}
      if(pivot){c.translate(pivot[0],pivot[1]);c.rotate((pose[part]||0)*Math.PI/180);c.translate(-pivot[0],-pivot[1]);}
      for(const f of inner)f(c,pose,outer,outerWidth);
      if(saved)c.restore();
    };
  }
  return compile(doc.documentElement);
}
const ARTISTS=ART.map(compileCat);
function joints(state,phase,id){
  const s=Math.sin(phase),v=Math.cos(phase),p={head:-1.4+1.9*s,tail:4+8*s,tailtip:8*v};
  for(const [j,shift] of [['frontN',0],['frontF',Math.PI*.88],['hindN',Math.PI*.96],['hindF',Math.PI*.18]]){
    const a=Math.sin(phase+shift),fore=j.startsWith('front');
    p[j]=state==='run'?(fore?29:25)*a:state==='brace'?(fore?-14:24):state==='down'?(fore?-61:65):state==='hang'?(fore?-95:26):state==='jump'?(fore?-42+9*a:37+8*a):state==='hurt'?(fore?-25:25):state==='attack'?(fore?-54-14*a:14):fore?-1:2;
    p[j+'k']=state==='run'?(fore?11:-18)*Math.max(0,a):state==='jump'?(fore?21:-24):state==='hang'?(fore?47:-24):state==='down'?(fore?35:-32):state==='brace'?(fore?28:-35):state==='attack'?(fore?14:-28):0;
  }
  if(state==='brace') {p.head=8;p.tail=-23;p.tailtip=-14;}
  if(state==='attack'){p.head=-7;p.tail=-12+12*s;}
  if(state==='down'){p.head=17;p.tail=38;p.tailtip=-19;}
  return p;
}
const spriteCache=new Map();
function sprite(id,state,phase){
  const periodic=state==='run'?24:state==='idle'?12:12;
  const idx=mod(Math.floor(phase/TAU*periodic),periodic);
  const key=id+':'+state+':'+idx;
  if(spriteCache.has(key))return spriteCache.get(key);
  const canvas=document.createElement('canvas');canvas.width=260;canvas.height=195;
  const c=canvas.getContext('2d');c.translate(142,163);c.lineCap='round';c.lineJoin='round';
  const p=joints(state,idx/periodic*TAU,id);
  if(state==='brace'){c.translate(0,2);c.scale(1.02,.89);}
  if(state==='down')c.scale(1.04,.64);
  if(state==='attack'&&id===1)c.scale(1.04,.81);
  ARTISTS[id](c,p);spriteCache.set(key,canvas);return canvas;
}
function makeSky(room){
  const sky=document.createElement('canvas');sky.width=1320;sky.height=540;
  const idx=room<0?0:mod(room,8);
  const c=sky.getContext('2d'),r=noise(78311+idx*182);
  const themes=[
    ['#0b152a','#253b59','#586f85'],
    ['#0e132b','#2b3252','#6a566a'],
    ['#091829','#1e3f52','#9e6b58'],
    ['#091b2d','#1a4663','#6392a8'],
    ['#1b121c','#3f2630','#8a4f44'],
    ['#0d142c','#28305a','#7a6e98'],
    ['#0a1a2a','#19384d','#55829a'],
    ['#0b1024','#221f42','#a65e54']
  ];
  const [a,b,d]=themes[idx];
  box(c,0,0,1320,540,gradient(c,0,470,[[0,a],[.58,b],[1,d]]));
  // Soft winter aurora ribbon sweep
  const aur=c.createLinearGradient(140,24,1140,196);
  aur.addColorStop(0,'rgba(102, 194, 190, 0)');
  aur.addColorStop(.32,idx===4||idx===7?'rgba(255, 146, 128, .15)':idx===1||idx===5?'rgba(146, 178, 255, .15)':'rgba(118, 224, 206, .15)');
  aur.addColorStop(.68,idx===2||idx===7?'rgba(255, 168, 134, .13)':'rgba(246, 196, 109, .13)');
  aur.addColorStop(1,'rgba(102, 194, 190, 0)');
  c.save();c.fillStyle=aur;c.beginPath();c.moveTo(0,152);
  c.bezierCurveTo(320,42,610,184,960,56);c.bezierCurveTo(1140,16,1260,90,1320,68);
  c.lineTo(1320,194);c.bezierCurveTo(960,148,540,224,0,188);c.closePath();c.fill();c.restore();
  glow(c,809,262,405,167,'#f2c59f3a','#bb908500');
  glow(c,192,251,224,142,'#66c2be38','#509c9f00');
  for(let i=0;i<54;i++){
    const sx=r()*1310+5,sy=12+r()*188,sr=.7+r()*1.3;
    oval(c,sx,sy,sr,sr,i%5===0?'#ffe5a8cc':'#dceeff99');
    if(i%11===0){line(c,sx-3.2,sy,sx+3.2,sy,'#fff4d866',.7);line(c,sx,sy-3.2,sx,sy+3.2,'#fff4d866',.7);}
  }
  const mx=[728,1040,955,610,1080,490,880,680][idx],my=[106,95,79,84,112,92,86,74][idx];
  const halo=c.createRadialGradient(mx,my,2,mx,my,138);halo.addColorStop(0,'#fff3cf62');halo.addColorStop(.28,'#dceeff2b');halo.addColorStop(.64,'#8ad4d314');halo.addColorStop(1,'#c4d8d100');
  box(c,mx-138,my-138,276,276,halo);oval(c,mx,my,26,26,'#f2e5c2');
  oval(c,mx-6,my-4,19,19,'#f9eed255');oval(c,mx+8,my+6,6,5,'#d9c49655');
  for(let i=0;i<32;i++){const x=r()*1380-45,y=18+r()*142;poly(c,[x,y,x+20+r()*44,y-2,x+85+r()*54,y,x+43,y+2],'#5a708650');}
  for(let layer=0;layer<3;layer++){
    const base=[326,357,390][layer];let x=-8;
    while(x<1330){
      const bw=20+r()*(40+10*layer),bh=34+r()*(127+23*layer);const top=base-bh;
      const shade=[['#2c3c4c','#334654'],['#203342','#2b3f4d'],['#172835','#203540']][layer];
      box(c,x,top,bw,bh,shade[0]);box(c,x+3,top-3,bw*.72,3,shade[1]);
      // Snow-covered winter rooftops
      box(c,x-1,top-2,bw+1,3.2,layer===2?'#dcebf7':'#b4cbdc');
      if(r()>.56){box(c,x+bw*.18,top-9,bw*.52,9,shade[0]);box(c,x+bw*.18,top-10,bw*.52,2.5,'#cfe2f0');line(c,x+bw*.38,top-8,x+bw*.38,top-15-r()*12,shade[0],1.2);}
      box(c,x+bw*.79,top+2,bw*.21,bh-2,shade[1]);
      if(layer!==0&&r()>.42){
        const lit=r()>.55?'#79cabf':r()>.3?'#f0aa78':'#d96c72';
        box(c,x+1,top+1,bw*.73,1.25,lit);box(c,x+2,top+2,1.1,Math.min(27,bh*.35),lit);
      }
      for(let wy=top+8;wy<base-5;wy+=7+layer*2)for(let wx=x+4;wx<x+bw-5;wx+=6+layer*2)
        if(r()>.60)box(c,wx,wy,layer?3.8:2.1,1.4+r(),r()>.72?'#ffd284c8':r()>.45?'#8ee0d4b0':'#f07c7ea8');
      if(layer===2&&r()>.86){const sy=top+9;box(c,x+bw*.65,sy,3,24,'#bf756888');box(c,x+bw*.66,sy,1,23,'#ffd29ca8');}
      x+=bw+2+r()*6;
    }
  }
  const beacon=821-mod(idx,4)*52;
  poly(c,[beacon-31,327,beacon-31,170,beacon-23,162,beacon-23,140,beacon-14,135,beacon-12,115,beacon+7,114,beacon+7,129,beacon+18,134,beacon+19,159,beacon+33,166,beacon+33,327],'#223748');
  poly(c,[beacon+7,114,beacon+14,119,beacon+14,129,beacon+23,134,beacon+24,155,beacon+38,165,beacon+38,327,beacon+13,327,beacon+13,163,beacon+5,152],'#162a3a');
  box(c,beacon-13,113,22,3,'#e6f3ff');
  for(let yy=173;yy<320;yy+=9){box(c,beacon-26,yy,37,1.4,'#587181');box(c,beacon-24,yy+2,18,1,'#4c5d6a');}
  box(c,beacon+13,170,10,99,'#693b4d');box(c,beacon+15,172,2,93,'#ffca8f');box(c,beacon+20,173,1,80,'#ff7f74');
  glow(c,beacon+17,211,29,65,'#ff9c7830','#ff916c00');
  for(let j=0;j<6;j++){line(c,beacon-19,142+j*3,beacon+1,142+j*3,'#729191',.8);}
  const tx=270+mod(idx,4)*148;
  line(c,tx,219,tx,60,'#6d8790',1.4);line(c,tx-18,217,tx,102,'#45545d',2);
  line(c,tx+18,217,tx,102,'#45545d',2);
  for(let level=0;level<6;level++){const y=198-level*15,span=(y-102)*.15;line(c,tx-span,y,tx+span,y,level%2?'#f29b7e':'#8ce3cb',2);}
  oval(c,tx,60,2.5,2.5,'#ffe19c');
  box(c,0,339,1320,3,'#8db0c4');box(c,0,342,1320,10,'#1e313a');
  for(let i=0;i<14;i++)box(c,i*111,349,6,76,'#263943');
  box(c,0,390,1320,150,gradient(c,390,540,[[0,'#1c3241'],[1,'#0b1622']]));
  for(let i=0;i<230;i++){const x=r()*1320,y=396+r()*144;box(c,x,y,1+r()*39,1,r()>.85?'#cf8c6d66':'#7aa6b848');}
  for(const [rx,col] of [[tx,'#ffd18d66'],[beacon+16,'#ff8c7768'],[574,'#8ad4d34f'],[mx,'#fff1c250']]){
    for(let j=0;j<40;j++){
      const y=402+r()*134,spread=(y-390)*.23;const x=rx+(r()-.5)*spread*2;
      poly(c,[x,y,x+2+r()*spread,y-.6,x+8,y+1.6,x-4,y+1],col);
    }
  }
  return sky;
}
function stationArchitecture(c,room,cam,time,reduced,level){
  const idx=room<0?0:mod(room,8);
  const beat=Math.floor(time/.56)%3;
  c.save();c.translate(-cam*.37,0);
  if(!reduced){
    // Live starlight twinkles and subtle breathing aurora shimmer
    c.save();
    for(let s=0;s<9;s++){
      const tw=.35+.65*(.5+.5*Math.sin(time*2.6+s*1.7));
      c.globalAlpha=tw*.75;
      oval(c,140+s*132,34+(s*43)%95,1.4,1.4,s%2?'#fff2c6':'#bfefff');
    }
    const aurShift=Math.sin(time*.35)*18;
    const aurLive=c.createLinearGradient(180+aurShift,20,1040+aurShift,150);
    aurLive.addColorStop(0,'rgba(125,229,234,0)');
    aurLive.addColorStop(.5,`rgba(${idx===4||idx===7?'255,154,132':idx===1||idx===5?'168,186,255':'125,229,234'},${(.06+.03*Math.sin(time*.7)).toFixed(3)})`);
    aurLive.addColorStop(1,'rgba(246,196,109,0)');
    c.globalAlpha=1;c.fillStyle=aurLive;c.fillRect(100,18,1080,145);
    // Shimmering river reflections along the night harbor
    for(let r=0;r<12;r++){
      const ry=406+(r*11)%116,rx=180+r*96+Math.sin(time*1.8+r)*10;
      const rw=22+(r%4)*12+Math.sin(time*2.7+r*1.3)*5;
      box(c,rx,ry,rw,1.2,r%3===0?'rgba(255,212,140,.22)':r%3===1?'rgba(140,227,203,.18)':'rgba(255,140,122,.16)');
    }
    c.restore();
  }
  // Suspended maintenance catenary, with snow-dusted insulator stacks.
  for(let q=0;q<4;q++){
    const x=62+q*399;
    line(c,x,143,x,339,'#1b2b3a',3);line(c,x,164,x+46,137,'#253947',2);
    line(c,x-9,142,x+52,137,'#526773',3);line(c,x+38,136,x+38,146,'#6c837f',2);
    for(let j=0;j<3;j++)line(c,x+35,140+j*2,x+42,140+j*2,'#9ca89a',1);
    c.beginPath();c.moveTo(x+38,146);c.quadraticCurveTo(x+235,161,x+437,146);c.lineWidth=1.1;c.strokeStyle='#263b4b';c.stroke();
  }
  // Passing festive garland maintenance carriage on the distant viaduct + water reflection & harbor mist.
  const trainX=reduced?804:mod(time*(17+idx*2)+idx*371+834,1750)-250;
  glow(c,trainX+75,406,92,22,'rgba(255,212,130,.18)','rgba(255,212,130,0)');
  if(!reduced){
    const mistShift=mod(time*14,1320);
    const mistG=c.createLinearGradient(0,378,0,418);
    mistG.addColorStop(0,'rgba(176,214,228,0)');mistG.addColorStop(.5,'rgba(176,214,228,.08)');mistG.addColorStop(1,'rgba(176,214,228,0)');
    box(c,0,378,1320,40,mistG);
    for(let m=0;m<5;m++){
      const mx=mod(m*310+mistShift,1580)-130;
      glow(c,mx,398+(m%2)*6,130,18,'rgba(182,222,235,.065)','rgba(182,222,235,0)');
    }
  }
  panel(c,trainX,309,150,28,'#354d59','#769499',4);
  box(c,trainX+4,311,142,2.5,'#e8f4fc');box(c,trainX,330,149,3,'#cf5b5e');
  for(let j=0;j<10;j++)panel(c,trainX+9+j*13.5,316,10,8,j%3?'#ffe29e':'#a1e1ce',null,1);
  for(let j=0;j<7;j++)oval(c,trainX+14+j*20,314,1.6,1.6,['#ffd166','#ff7a75','#80e1c9'][j%3]);
  for(const dx of [16,45,104,133])oval(c,trainX+dx,336,4,3,'#172a35');
  // Snow-dusted iron canopy with volumetric lamp cones and holiday string bulbs.
  const roofX=[-100,-165,-76,-95,-120,-84,-105,-90][idx],roofY=[66,51,58,56,48,54,50,52][idx],length=[514,610,493,540,580,520,560,600][idx];
  poly(c,[roofX,roofY-30,roofX+length-84,roofY-30,roofX+length+20,roofY-8,roofX+length+14,roofY+1,roofX,roofY+7],'#172733');
  poly(c,[roofX,roofY+4,roofX+length+17,roofY-2,roofX+length+9,roofY+9,roofX,roofY+20],'#273d49');
  line(c,roofX,roofY+7,roofX+length+15,roofY+.5,'#dbeeff',2.2);
  const bulbCols=['#ffda77','#ff7f7a','#80e1c9'];
  for(let j=0;j<6;j++){
    const x=roofX+18+j*77;
    line(c,x,roofY+14,x+32,roofY+28,'#334c52',2);line(c,x+32,roofY+28,x+57,roofY+12,'#334c52',2);
    const bx=x+32,by=roofY+29,activeBulb=(j%3)===beat;
    oval(c,bx,by,activeBulb?3.2:2.2,activeBulb?3.2:2.2,bulbCols[j%3]);
    if(activeBulb&&!reduced)glow(c,bx,by,11,11,bulbCols[j%3]+'55',bulbCols[j%3]+'00');
    if(j%2===1){
      const lx=x+35,ly=roofY+22;
      line(c,lx,roofY+12,lx,ly+1,'#293b44',2);
      poly(c,[lx-9,ly+2,lx+9,ly+2,lx+13,ly+7,lx-13,ly+7],'#243846');
      box(c,lx-9,ly+7,18,2,'#ffe4aa');
      // Volumetric warm downward lamp cone
      const cone=c.createLinearGradient(lx,ly+9,lx,ly+230);
      cone.addColorStop(0,'rgba(255, 224, 154, 0.16)');
      cone.addColorStop(.55,'rgba(255, 214, 130, 0.05)');
      cone.addColorStop(1,'rgba(255, 214, 130, 0)');
      poly(c,[lx-10,ly+9,lx+10,ly+9,lx+74,ly+230,lx-74,ly+230],cone);
      glow(c,lx,ly+12,44,28,'#ffd38538','#edcd8b00');
    }
  }
  const pole=roofX+143;
  box(c,pole-5,roofY+17,10,312-roofY,'#273a45');line(c,pole-4,roofY+17,pole-4,312,'#60777a',1.4);
  for(let yy=roofY+32;yy<310;yy+=32){box(c,pole-5,yy,10,2,'#415862');}
  const signX=pole+33,signY=roofY+42;
  const cnTitle=level?.snowTitle||(room<0?'启程雪夜教学站':['落雪候车台','暖灯检票夹层','双月台 · 雪夜末班车'][mod(idx,3)]);
  const enTitle=level?.snowEn||(room<0?'SNOWY TRAINING DOCK':['SNOWFALL PLATFORM','LANTERN TICKET BAY','MIDNIGHT LAST CAR'][mod(idx,3)]);
  c.font='700 10.5px "Microsoft YaHei UI","PingFang SC",sans-serif';const cnW=c.measureText(cnTitle).width;
  c.font='600 6.5px "Microsoft YaHei UI","PingFang SC",sans-serif';const enW=c.measureText(enTitle).width;
  const signW=Math.max(162,Math.ceil(Math.max(cnW,enW))+28);
  line(c,signX+10,roofY+12,signX+10,signY,'#637779',1);line(c,signX+signW-14,roofY+12,signX+signW-14,signY,'#637779',1);
  panel(c,signX,signY,signW,36,'#1e3b40','#84b2a5',2);
  box(c,signX+4,signY+4,4,28,'#ffcb77');
  lettering(c,cnTitle,signX+14,signY+14,10.5,'#f4ebd3','left',700);
  lettering(c,enTitle,signX+14,signY+27,6.5,'#a9d2c4','left',600);
  c.restore();
}
function support(c,p){
  if(p.kind==='net'||p.kind==='bridge'||p.gate||p.w<80)return;
  const y=p.y+(p.h||20),bottom=552;
  if(y>bottom-18)return;
  const interval=170;
  c.save();c.beginPath();c.rect(p.x,y,p.w,bottom-y);c.clip();
  for(let x=p.x+20;x<p.x+p.w;x+=interval){
    box(c,x,y,7,bottom-y,'#1a2a36');line(c,x+1,y,x+1,bottom,'#44575d',1);
    line(c,x+7,y+57,x+75,y,'#263943',5);line(c,x+8,y+53,x+74,y,'#49585d',1);
    line(c,x-1,y+55,x-57,y,'#22333f',3);
    for(let v=y+12;v<bottom;v+=23)box(c,x+2,v,2,2,'#66726d');
  }
  c.restore();
}
function platform(c,p,room){
  const x=p.x,y=p.y,w=p.w,h=p.h||40;
  c.save();
  if(p.kind==='net'){
    box(c,x,y,w,h,'#2a4248');line(c,x,y,x+w,y,'#b9cec1',2);
    c.beginPath();c.rect(x,y,w,Math.min(h,18));c.clip();for(let q=x-20;q<x+w+20;q+=13){line(c,q,y,q+17,y+17,'#6b9b96',1);line(c,q,y+17,q+17,y,'#70968a',1);}
    c.restore();return;
  }
  const bridge=p.kind==='bridge'||!!p.gate;
  const ice=p.surface==='ice';
  const metal=ice?'#5a99b5':bridge?'#456563':p.kind==='ledge'?'#4c6267':'#41515a';
  box(c,x,y,w,h,gradient(c,y,y+h,[[0,metal],[.28,ice?'#366b85':'#303f48'],[1,'#172631']]));
  box(c,x,y,w,3,ice?'#c6f2ff':bridge?'#abd4bd':'#dfebf5');box(c,x,y+3,w,3,ice?'#7ec8df':'#657e7c');box(c,x,y+7,w,2,'#1c3037');
  if(!bridge){
    // Soft winter snowdrift lip along upper platform deck
    for(let q=x+16;q<x+w-22;q+=34){
      const dw=Math.min(18,x+w-16-q);
      if(dw>6)oval(c,q+dw*.5,y+1,dw*.5,1.8,ice?'rgba(232,251,255,.72)':'rgba(236,247,255,.55)');
    }
  }
  c.beginPath();c.rect(x,y,w,h);c.clip();
  if(ice){
    for(let q=x+8;q<x+w;q+=24){line(c,q,y+3,q-7,y+h-2,'#dff8ff88',1.6);line(c,q+9,y+5,q+4,y+h-4,'#9de2f466',1);}
    line(c,x+2,y+1.5,x+w-2,y+1.5,'rgba(255,255,255,.65)',1);
  }else if(bridge){
    for(let q=x+4;q<x+w;q+=14){line(c,q,y+4,q,y+14,'#233a41',2);line(c,q+1,y+15,q+9,y+15,'#c8af71',2);}
    for(let q=x;q<x+w;q+=45){line(c,q,y+18,q+23,y+h-3,'#608282',2);line(c,q+23,y+h-3,q+46,y+18,'#608282',2);}
  }else{
    for(let q=x+15;q<x+w;q+=77){
      line(c,q,y+11,q-1,y+h,'#182a36',2);box(c,q+1,y+12,2,3,'#839594');box(c,q-6,y+13,3,2,'#657982');
      line(c,q+10,y+23,q+45,y+23,'#263a43',2);
      if(h>35){line(c,q+12,y+32,q+52,y+32,'#485b61',1);line(c,q+14,y+35,q+55,y+35,'#20303b',1);}
    }
  }
  // White-painted grip marks tell players which edges they can catch.
  for(const px of [x+2,x+w-15]){box(c,px,y,13,4,'#fff4dc');if(w>38)box(c,px+2,y+4,3,5,'#96a7a1');}
  c.restore();
  if(ice){for(let q=x+10;q<x+w-8;q+=22)poly(c,[q,y+h,q+6,y+h,q+3,y+h+6],'#9ee5f799');}
}
function giftPad(c,g,time){
  const w=g.w||38,x=g.x-w*.5,y=g.y,squish=g.bounceAnim>0?Math.sin(g.bounceAnim/.35*Math.PI)*5:0;
  const h=14-squish;
  c.save();
  if(g.bounceAnim>0){
    const q=1-clamp(g.bounceAnim/.35,0,1);
    for(let r=0;r<2;r++){
      c.save();c.globalAlpha=(1-q)*(.62-r*.22);
      c.strokeStyle=r?HONEY:MINT;c.lineWidth=1.6;
      c.beginPath();c.ellipse(g.x,y-2,w*.45+q*(26+r*14),5+q*(11+r*5),0,0,TAU);c.stroke();
      c.restore();
    }
  }
  panel(c,x,y-h,w,h,'#c93a46','#201c2c',3);
  box(c,g.x-3,y-h,6,h,'#ffd166');
  box(c,x-1,y-h-3,w+2,4,'#e34c58');
  box(c,g.x-4,y-h-3,8,4,'#ffe48f');
  poly(c,[g.x,y-h-3,g.x-8,y-h-9,g.x-2,y-h-9],HONEY);
  poly(c,[g.x,y-h-3,g.x+8,y-h-9,g.x+2,y-h-9],HONEY);
  c.restore();
}
function collectible(c,item,time,reduced){
  if(item.taken)return;
  const bob=reduced?0:Math.sin(time*3.2+item.x*.05)*4;
  const x=item.x,y=item.y+bob;
  c.save();
  glow(c,x,y,22,22,'#ffe49b55','#ffe49b00');
  if(!reduced){
    for(let k=0;k<3;k++){
      const a=time*2.1+k*(TAU/3)+item.x*.02;
      const ox=x+Math.cos(a)*17,oy=y+Math.sin(a)*10;
      oval(c,ox,oy,1.8,1.8,k%2?MINT:'#fff2bd');
    }
  }
  panel(c,x-9,y-9,18,18,'#d9464f','#fff0c7',3);
  box(c,x-2,y-9,4,18,'#ffd269');box(c,x-9,y-2,18,4,'#ffd269');
  poly(c,[x,y-9,x-6,y-14,x-1,y-14],'#80e1c9');poly(c,[x,y-9,x+6,y-14,x+1,y-14],'#80e1c9');
  c.restore();
}
function christmasTree(c,x,y,lit,time,reduced){
  c.save();
  box(c,x-4,y-14,8,14,'#5a3b2c');
  for(let layer=0;layer<3;layer++){
    const ty=y-12-layer*18,hw=26-layer*6,hh=26-layer*2;
    poly(c,[x,ty-hh,x-hw,ty,x+hw,ty],'#1f5949','#12292a',1.4);
    poly(c,[x,ty-hh,x-hw*.65,ty-hh*.42,x+hw*.65,ty-hh*.42],'#dbeeff66');
  }
  const starCol=lit?'#ffe17a':'#93a5a8';
  glow(c,x,y-64,lit?22:10,lit?22:10,lit?'#ffe48b66':'#ffffff18','#00000000');
  poly(c,[x,y-70,x-5,y-60,x+5,y-60],starCol);
  poly(c,[x-6,y-66,x+6,y-66,x,y-58],starCol);
  const ornaments=[[-11,y-18],[8,y-22],[-7,y-36],[7,y-39],[0,y-50]];
  ornaments.forEach(([ox,oy],i)=>{
    const pulse=lit&&(reduced||Math.floor(time*3+i)%3===0);
    oval(c,x+ox,oy,2.3,2.3,pulse?['#ff7f7a','#ffd166','#80e1c9'][i%3]:'#48656b');
  });
  c.restore();
}
function ladder(c,l){
  const x=l.x,upperX=l.topX??x,top=l.topY,btm=l.y;const d=btm-top;
  line(c,x-8,btm,upperX-8,top,'#1c2931',6);line(c,x+8,btm,upperX+8,top,'#1c2931',6);
  line(c,x-8,btm,upperX-8,top,'#c5aa78',2);line(c,x+8,btm,upperX+8,top,'#c5aa78',2);
  for(let j=0;j<d;j+=12){const cx=x+(upperX-x)*j/d;line(c,cx-6,btm-j,cx+6,btm-j,'#c8b28b',2.4);}
}
function plate(c,p){
  const x=p.x,y=p.y,w=p.w||48,lit=p.pressed;
  glow(c,x+w*.5,y-3,w*.7,14,lit?'#80e1c930':'#ffd16622','#00000000');
  box(c,x-2,y-3,w+4,7,'#24323c');box(c,x,y-(lit?3:6),w,5,lit?MINT:'#c49a61');
  box(c,x+2,y-(lit?3:6),w-4,1.3,lit?'#d2fff2':'#ffe7ad');
  for(let r=x+4;r<x+w-4;r+=8)line(c,r,y-3,r+3,y-6,lit?'#40776d':'#7e643f',1.4);
  oval(c,x+w/2,y+6,2.5,2.5,lit?MINT:'#755b45');
  if(p.auxiliary){
    panel(c,x+w/2-12,y+4,24,12,'#31434b','#84958a',2);
    box(c,x+w/2-3,y+7,6,6,lit?MINT:HONEY);
  }
}
function crate(c,b){
  const w=b.w||32,h=b.h||32,x=b.x-w/2,y=b.y-h;
  panel(c,x,y,w,h,'#8a6846','#2c3236',2);
  panel(c,x+3,y+3,w-6,h-6,'#b68b57','#cfad77',1);
  line(c,x+4,y+4,x+w-4,y+h-4,'#7e5b41',4);line(c,x+w-4,y+4,x+4,y+h-4,'#cfaa72',4);
  for(const dx of [3,w-4])for(const dy of [3,h-4])oval(c,x+dx,y+dy,1.4,1.4,'#38434a');
}
function switchLever(c,s){
  const x=s.x,y=s.y;
  panel(c,x-9,y-24,18,25,'#2a3941','#79908b',2);line(c,x,y-12,x+(s.on?9:-7),y-30,s.on?MINT:HONEY,3);oval(c,x+(s.on?9:-7),y-30,3.8,3.8,s.on?MINT:HONEY);
  oval(c,x,y-12,3.6,3.6,'#a7bcb1');
}
function scanner(c,h,time,reduced=false){
  const w=h.w||70,x=h.x-w*.5,y=h.y,from=y-135;
  const active=!!h.active;
  const end=x+w*.5;
  poly(c,[end-4,from+10,end+4,from+10,x+w,y+2,x,y+2],active?'#f58c6839':'#c29c6320');
  for(const side of [x,x+w])line(c,end,from+10,side,y,active?'#ff947958':'#c9ab713b',1);
  if(active&&!reduced){
    const sweep=mod(time*1.35,1);
    const sy=from+12+sweep*(y-from-12);
    const sw=4+(w-4)*sweep;
    line(c,end-sw*.5,sy,end+sw*.5,sy,'rgba(255,168,140,.68)',1.6);
    glow(c,end,y,w*.56,10,'rgba(255,134,116,.38)','rgba(255,134,116,0)');
  }
  panel(c,end-14,from,28,11,'#273642','#a3b3a4',2);
  for(let j=0;j<3;j++)oval(c,end-8+j*8,from+5,2.4,2.4,j<=Math.floor((h.phase||0)*3)?(active?ROSE:HONEY):'#52626a');
  if(active)box(c,x,y-1,w,3,'#ff9e7890');
}
function moverPlatform(c,m,time){
  const x=m.x,y=m.y,w=m.w,h=m.h||18;
  c.save();
  const x0=m.originX??x,y0=m.originY??y,dx=m.dx||0,dy=m.dy||0;
  c.setLineDash([6,6]);
  line(c,x0+w*.5,y0+h*.5,x0+dx+w*.5,y0+dy+h*.5,'rgba(142,219,210,.36)',2);
  c.setLineDash([]);
  oval(c,x0+w*.5,y0+h*.5,3,3,'rgba(246,196,109,.5)');
  oval(c,x0+dx+w*.5,y0+dy+h*.5,3,3,'rgba(246,196,109,.5)');
  panel(c,x,y,w,h,'#2a4a58','#8edbd2',4);
  box(c,x+3,y+1,w-6,3,'#e2f5ff');
  box(c,x+8,y+h-5,w-16,3,'#f6c46d');
  const pulse=.6+.4*Math.sin(time*5);
  oval(c,x+10,y+h*.5,2.8,2.8,`rgba(255,220,130,${pulse.toFixed(2)})`);
  oval(c,x+w-10,y+h*.5,2.8,2.8,`rgba(255,220,130,${pulse.toFixed(2)})`);
  c.restore();
}
function checkpointPost(c,cp,time,reduced){
  const x=cp.x,y=cp.y,on=!!cp.active;
  c.save();
  line(c,x,y,x,y-46,'#2d414d',4);
  panel(c,x-9,y-56,18,16,'#182a35',on?MINT:HONEY,3);
  oval(c,x,y-48,4.2,4.2,on?MINT:HONEY);
  if(on||!reduced)glow(c,x,y-48,on?26:14,on?26:14,on?'#80e1c955':'#ffd16630','#00000000');
  if(on)lettering(c,'已存档',x,y-65,9,MINT,'center',700);
  c.restore();
}
function drawBoss(c,b,time,reduced){
  if(!b)return;
  c.save();
  const x=b.x,y=b.y,w=b.w,h=b.h;
  const flash=b.invuln>0&&!reduced&&Math.floor(time*14)%2;
  if(b.state==='defeated'){
    c.globalAlpha=.42;
    panel(c,x-w*.5,y-h*.52,w,h*.52,'#28313a','#6d787d',6);
    lettering(c,'已瘫痪',x,y-h*.26,11,'#a9c2c9','center',700);
    c.restore();return;
  }
  if(flash)c.globalAlpha=.68;
  oval(c,x,y+2,w*.56,6,'#09121cbb');
  if(b.kind==='mech'){
    box(c,x-32,y-22,22,22,'#38464f');box(c,x+10,y-22,22,22,'#38464f');
    panel(c,x-w*.5,y-h+16,w,h-34,'#3a4954','#c49a61',10);
    box(c,x-w*.46,y-h+22,w*.92,8,'#8c4a40');
    for(const sx of [-32,20]){
      panel(c,x+sx,y-h-8,12,26,'#2b3740','#8a999a',2);
      if(!reduced){const u=mod(time*.9+(sx>0?.5:0),1);c.save();c.globalAlpha=(1-u)*.38;oval(c,x+sx+6-u*18,y-h-14-u*26,5+u*7,4+u*5,'#dceeff');c.restore();}
    }
    const eyeCol=b.state==='vulnerable'||!b.shield?'#7ef7d6':b.state==='telegraph'?'#ff6b6b':'#ffd166';
    glow(c,x,y-h*.56,28,22,eyeCol+'55',eyeCol+'00');
    panel(c,x-20,y-h*.68,40,22,'#14212b',eyeCol,6);
    oval(c,x+b.face*6,y-h*.57,7,7,eyeCol);
  }else{
    for(let k=-2;k<=2;k++)oval(c,x+k*24,y-10,11,10,'#212b33');
    panel(c,x-w*.48,y-h+18,w*.96,h-32,'#2c3d4b','#d96b62',8);
    box(c,x-w*.46,y-h+26,w*.92,7,'#f6c46d');
    const s=b.face||-1;
    poly(c,[x+s*w*.44,y-14,x+s*(w*.66),y-6,x+s*w*.46,y-58],'#8bb3c7','#e4f5ff',2);
    const eyeCol=b.state==='vulnerable'||!b.shield?'#7ef7d6':b.state==='telegraph'?'#ff5c5c':'#ffb366';
    glow(c,x,y-h*.52,32,22,eyeCol+'55',eyeCol+'00');
    panel(c,x-22,y-h*.64,44,24,'#16222c',eyeCol,5);
    oval(c,x,y-h*.52,8,8,eyeCol);
    if(b.state==='telegraph'&&b.attackKind==='charge'){
      const dir=b.face||-1;
      const g=c.createLinearGradient(x,y-48,x+dir*320,y-48);
      g.addColorStop(0,'rgba(255,102,102,.38)');g.addColorStop(1,'rgba(255,102,102,0)');
      poly(c,[x+dir*w*.46,y-60,x+dir*w*.46,y-30,x+dir*340,y-6,x+dir*340,y-86],g);
    }
  }
  if(b.shield){
    c.save();c.strokeStyle='rgba(142,219,210,.72)';c.lineWidth=2.5;
    c.beginPath();c.ellipse(x,y-h*.48,w*.64,h*.6,0,Math.PI,TAU);c.stroke();
    c.globalAlpha=.14;c.fillStyle='#8edbd2';c.fill();c.restore();
  }else if(b.state==='vulnerable'){
    c.save();c.setLineDash([6,4]);c.strokeStyle='#ffdc73';c.lineWidth=2.4;
    c.beginPath();c.ellipse(x,y-h*.48,w*.62,h*.58,0,0,TAU);c.stroke();c.restore();
    lettering(c,'核心暴露！快攻击！',x,y-h-18,11,'#ffe07d','center',800);
  }
  if(b.state==='telegraph'){
    const warnLbl=b.attackKind==='beam'?'⚠ 低空光束预警':b.attackKind==='shock'?'⚠ 地面震波预警':b.attackKind==='bombs'?'⚠ 冰雷落点预警':'⚠ 高速冲锋预警';
    lettering(c,warnLbl,x,y-h-20,11.5,'#ff8d87','center',800);
  }
  for(const hz of b.hazards||[]){
    if(hz.kind==='beam'){
      const g=c.createLinearGradient(0,hz.y-hz.h*.5,0,hz.y+hz.h*.5);
      g.addColorStop(0,'rgba(255,112,110,.15)');g.addColorStop(.5,'rgba(255,220,165,.95)');g.addColorStop(1,'rgba(255,112,110,.15)');
      box(c,hz.x-hz.w*.5,hz.y-hz.h*.5,hz.w,hz.h,g);
    }else if(hz.kind==='shock'){
      oval(c,hz.x,hz.y-6,hz.w*.55,10,'rgba(255,130,115,.85)');
      oval(c,hz.x,hz.y-10,hz.w*.3,6,'#ffe6ba');
    }else if(hz.kind==='bomb'){
      if(hz.warn>0){
        const q=clamp(hz.warn/.95,0,1);
        c.save();c.strokeStyle='rgba(255,108,108,.85)';c.lineWidth=2;
        c.beginPath();c.ellipse(hz.x,hz.y-2,hz.w*.5*(1-q*.4),9,0,0,TAU);c.stroke();
        oval(c,hz.x,hz.y-120*q-12,9,9,'#bceeff');c.restore();
      }else{
        glow(c,hz.x,hz.y-14,hz.w*.7,32,'rgba(255,146,120,.75)','rgba(255,146,120,0)');
        oval(c,hz.x,hz.y-10,hz.w*.45,16,'#ffd8a8');
      }
    }
  }
  c.restore();
}
function drawBossHud(c,b){
  if(!b||b.state==='defeated')return;
  const bw=360,bh=26,bx=(W-bw)*.5,by=H-36;
  c.save();
  panel(c,bx,by,bw,bh,'rgba(9,20,30,.92)',b.shield?'#8edbd2':'#ffca79',7);
  lettering(c,b.name+' · P'+b.phase,bx+12,by+13,10.5,'#f4ebd3','left',750);
  const pipW=20,pipH=9,startX=bx+bw-12-b.maxHp*(pipW+5)+5;
  for(let i=0;i<b.maxHp;i++){
    panel(c,startX+i*(pipW+5),by+8.5,pipW,pipH,i<b.hp?(b.shield?'#ff7e75':'#ffd166'):'#233742','#0b1622',2);
  }
  const tag=b.shield?'护盾':'破盾';
  lettering(c,tag,startX-10,by+13,9.5,b.shield?'#8edbd2':'#ffd166','right',700);
  c.restore();
}
function tram(c,e,room,time,arrived,firstTrain=true,lit=false,reduced=false,hasTrainTimer=false){
  const x=e.x,y=e.y,w=e.w||100;
  const mid=x+w/2;
  christmasTree(c,x-26,y,lit||arrived,time,reduced);
  if(room===2||hasTrainTimer){
    const len=Math.max(122,w+16);
    if(arrived||lit){
      const beam=c.createLinearGradient(mid,y-58,mid+125,y);
      beam.addColorStop(0,'rgba(255,226,154,.24)');beam.addColorStop(1,'rgba(255,226,154,0)');
      poly(c,[mid+16,y-52,mid+len*.5+8,y-58,mid+len*.5+125,y+2,mid+16,y+2],beam);
    }
    if(!reduced){
      for(let s=0;s<4;s++){
        const u=mod(time*.62+s*.25,1);
        c.save();c.globalAlpha=(1-u)*.32;
        oval(c,mid-len*.28-u*26,y-88-u*34,4+u*8,3+u*5,'#dceeff');
        c.restore();
      }
    }
    panel(c,mid-len/2,y-83,len,78,'#233745','#84918c',7);
    box(c,mid-len/2+4,y-84,len-8,3,'#e2f1fc');
    box(c,mid-len/2+5,y-77,len-10,3,'#d6a55e');
    box(c,mid-len/2,y-20,len,9,'#c85355');
    for(let j=0;j<3;j++)panel(c,mid-len/2+11+j*(len-15)/3,y-65,(len-33)/3,35,'#ffe1a6','#172b38',4);
    panel(c,mid-16,y-67,32,61,'#21303b','#a4b5ae',2);line(c,mid,y-67,mid,y-6,'#7a8987',1);
    lettering(c,firstTrain?'雪夜首班车':'雪夜加开车',mid,y-94,11,'#f2e5cb');
  }else{
    line(c,x+2,y,x+2,y-69,'#293840',5);line(c,x+w-2,y,x+w-2,y-69,'#293840',5);
    panel(c,x-2,y-81,w+4,16,'#1f3f46','#82b6a6',2);
    box(c,x,y-83,w,2.5,'#e2f1fc');
    lettering(c,'雪夜出口　→',mid,y-73,10,'#c4f4dc');
    for(const dx of [x+3,x+w-3]){
      box(c,dx-3,y-60,6,50,'#576b69');box(c,dx-2,y-57,3,14,arrived?MINT:'#dcaf72');
      if(arrived||lit)glow(c,dx,y-50,18,18,arrived?'#80e1c944':'#ffd27a38','#00000000');
    }
  }
}
function chip(c,x,y){
  c.save();c.translate(x,y);c.rotate(-.12);
  line(c,-5,-5,-5,-9,'#e9c76e',1);line(c,0,-5,0,-9,'#e9c76e',1);line(c,5,-5,5,-9,'#e9c76e',1);
  panel(c,-7,-6,14,11,'#7a593b','#ffe0a0',1.8);box(c,-4,-3,8,4,'#f7cb70');c.restore();
}
function catTreat(c,x,y,time,ready,exitReady,celebrating,celebrateTime,reduced){
  const bob=reduced?0:Math.sin(time*3.5)*(celebrating?6:3.8);
  const lift=celebrating?Math.min(28,(celebrateTime||0)*28):0;
  const ty=y-36+bob-lift;
  c.save();
  if(celebrating||exitReady){
    glow(c,x,ty,46,34,'#ffe49e88','#80e1c900');
    const pulse=reduced?1:.75+.25*Math.sin(time*8);
    c.strokeStyle='#9cf4d8';c.lineWidth=1.8;
    c.beginPath();c.ellipse(x,ty,22+4*pulse,14+3*pulse,0,0,TAU);c.stroke();
  }else if(ready){
    glow(c,x,ty,30,22,'#ffe09950','#ffca7900');
  }else{
    glow(c,x,ty,20,14,'#ffd08028','#ffd08000');
  }
  if((ready||exitReady||celebrating)&&!reduced){
    for(let k=0;k<4;k++){
      const a=time*2.2+k*TAU/4,sx=x+Math.cos(a)*20,sy=ty+Math.sin(a)*11;
      line(c,sx-3,sy,sx+3,sy,'#fff4d6',1.4);line(c,sx,sy-3,sx,sy+3,'#fff4d6',1.4);
    }
  }
  c.save();c.translate(x,ty);c.rotate(celebrating?Math.sin(time*12)*.14:-.2);
  poly(c,[-15,7,12,6,15,-4,-13,-7],ready||celebrating?'#c87c43':'#9c6b48',INK,1.8);
  poly(c,[-17,8,-12,8,-11,-8,-16,-8],'#3c9a92',INK,1.4);
  poly(c,[12,5,19,2,19,-2,14,-4],'#fff0d0',INK,1.2);
  box(c,-4,-6,4,13,'#ffd166');
  oval(c,18,0,2.6,1.8,'#ff7f7a');
  line(c,-10,-1,5,-1,'#fff2cf',1.6);oval(c,-10,-1,2.2,2.2,'#fff2cf');
  c.restore();
  panel(c,x-26,ty-22,52,13,'#142530e0',exitReady||celebrating?MINT:ready?HONEY:'#758e91',3);
  lettering(c,'圣诞猫条',x,ty-15.5,9,exitReady||celebrating?MINT:HONEY,'center',700);
  c.restore();
}
function celebrationBurst(c,x,y,ct,reduced){
  if(reduced)return;
  const cols=['#ffd187','#80e1c9','#ff8476','#b6b7fa','#fff2cf'];
  c.save();
  for(let j=0;j<20;j++){
    const a=(j/20)*TAU+.35*(j%3),dist=18+ct*(58+16*(j%4));
    const px=x+Math.cos(a)*dist,py=y+Math.sin(a)*dist*.72+ct*ct*32;
    const alpha=clamp(1-ct/1.9,0,1);
    c.globalAlpha=alpha;
    if(j%4===0){
      lettering(c,'♥',px,py,11,'#ff8d87','center',700);
    }else{
      c.save();c.translate(px,py);c.rotate(ct*5+j);
      box(c,-4,-2,8,4,cols[j%cols.length]);c.restore();
    }
  }
  c.restore();
}
function guide(c,points,risk){
  if(!points||points.length<2)return;
  c.save();c.strokeStyle=risk?ROSE:'#c7f9dd';c.lineWidth=1.7;
  const paths=new Map();
  for(const p of points){if(!paths.has(p.cat))paths.set(p.cat,[]);paths.get(p.cat).push(p);}
  for(const route of paths.values()){
    c.setLineDash([3,6]);c.beginPath();route.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();c.setLineDash([]);
    const end=route[route.length-1];oval(c,end.x,end.y,7,2.1,'#90f3cf99');
  }
  c.restore();
}
function drawCat(c,cat,i,active,time,hasChip,atRisk,motion,celebrating=false){
  const x=cat.x,y=cat.y,face=cat.face||1;
  const state=cat.hp<=0?'down':celebrating?'idle':cat.state||'idle';
  let phase=motion?0:time*(celebrating?14:state==='run'?11.2:state==='idle'?2.6:6.1)+i*2.6;
  const sz=.397;
  if(cat.grounded)oval(c,x,y+1,state==='down'?22:18,3.1,'#0c1727aa');
  let bounce=motion?0:celebrating?-Math.abs(Math.sin(time*9.5+i*1.1))*12:state==='run'?-Math.abs(Math.sin(phase))*1.8:0;
  const sq=motion?0:(cat.squash||0);
  const chargeJitter=cat.charging&&!motion?Math.sin(time*55)*1.2:0;
  c.save();c.translate(x+chargeJitter,y+bounce);c.scale(face*(1+.14*sq),1-.16*sq);
  if(state==='hurt'&&!motion)c.rotate(-.10);
  const spriteImage=sprite(i,state,phase);
  if(cat.invuln>.02&&!motion&&Math.floor(time*12)%2)c.globalAlpha=.72;
  c.drawImage(spriteImage,-142*sz,-163*sz,spriteImage.width*sz,spriteImage.height*sz);
  if(hasChip)chip(c,cat.state==='down'?6:2,cat.state==='brace'?-29:-36);
  c.restore();
  if(state==='brace'){
    const ax=x+(cat.face||1)*24;line(c,ax,y-18,ax+face*8,y-22,MINT,2);line(c,ax,y-11,ax+face*8,y-15,MINT,2);
    box(c,x-12,y+2,24,2,'#8ee5c6');
  }
  if(cat.charging){
    const q=clamp(cat.charge/.48,0,1),dir=cat.face||1;
    const radius=51+q*18;c.save();c.translate(x,y-13);c.scale(dir,1);
    c.strokeStyle=HONEY;c.lineWidth=1.4;c.setLineDash([4,4]);c.beginPath();c.ellipse(0,0,radius,14,0,-.56,.56);c.stroke();c.setLineDash([]);
    if(!motion){
      for(let m=0;m<5;m++){
        const u=mod(time*2.6+m*.2,1);
        const a=m*TAU/5+time*2.2;
        const rIn=(1-u)*32+6;
        c.globalAlpha=u*.8;
        oval(c,Math.cos(a)*rIn,Math.sin(a)*rIn*.55,1.8,1.8,m%2?MINT:HONEY);
      }
      c.globalAlpha=1;
    }
    panel(c,-13,15,26,3,'#2d2b28',null,1);box(c,-12,16,24*q,1.5,HONEY);c.restore();
  }
  if(cat.emote&&!motion){
    const ey=y-76;
    if(cat.emote.kind==='dizzy'){
      for(let s=0;s<2;s++){
        const a=time*8+s*Math.PI;
        lettering(c,'✦',x+Math.cos(a)*11,ey+Math.sin(a)*3,10,HONEY);
      }
    }else if(cat.emote.kind==='happy'||cat.emote.kind==='spark'){
      lettering(c,cat.emote.kind==='spark'?'♪':'★',x+face*10,ey-Math.abs(Math.sin(time*7))*5,11,MINT);
    }
  }
  let tagY=y-(state==='down'?39:67);
  const outline=atRisk?ROSE:active?ACCENT[i]:'#a2b3b1';
  panel(c,x-10,tagY-6,20,13,active?ACCENT[i]:'#152632e3',outline,3);
  lettering(c,String(i+1),x,tagY+.3,10,active?INK:outline,'center',750);
  if(active)poly(c,[x-3,tagY+6,x+3,tagY+6,x,tagY+10],outline);
  if(atRisk&&!active){
    poly(c,[x+12,tagY+4,x+17,tagY-5,x+22,tagY+4],ROSE);
    line(c,x+17,tagY-2,x+17,tagY+1,INK,1.4);
  }
  if(cat.hp===0){
    lettering(c,'扶起',x,tagY-14,10,ROSE);
    if(cat.reviveProgress>0){
      panel(c,x-14,tagY-25,28,3,'#25323d',null,1);
      box(c,x-14,tagY-25,28*clamp(cat.reviveProgress/.55,0,1),3,MINT);
    }
  }
}
function effect(c,e){
  const rem=clamp(e.life/(e.maxLife||1),0,1),q=1-rem;
  if(!rem)return;c.save();c.globalAlpha=rem;c.translate(e.x,e.y);
  const color=e.type==='hit'?ROSE:e.type==='treat'||e.type==='bell'?HONEY:e.type==='rescue'||e.type==='gate'||e.type==='airRelay'?MINT:HONEY;
  if(['surge','pulse','relay','airRelay','perfectBeat'].includes(e.type)){
    const col=e.type==='perfectBeat'?HONEY:e.type==='surge'?ROSE:MINT;
    c.strokeStyle=col;c.lineWidth=1+2.2*rem;c.beginPath();c.ellipse(0,-14,7+q*76,6+q*32,0,0,TAU);c.stroke();
    c.save();c.globalAlpha=rem*.42;c.lineWidth=1.2;c.beginPath();c.ellipse(0,-14,14+q*94,10+q*40,0,0,TAU);c.stroke();c.restore();
    if(e.type==='perfectBeat'||e.type==='airRelay'){
      for(let j=0;j<6;j++){const a=j*TAU/6+q*1.8;lettering(c,'❄',Math.cos(a)*(12+q*42),-14+Math.sin(a)*(8+q*20),10,e.type==='perfectBeat'?HONEY:MINT);}
    }
  }else if(e.type==='treat'||e.type==='bell'){
    c.strokeStyle=HONEY;c.lineWidth=2.2*rem;c.beginPath();c.ellipse(0,0,10+q*48,8+q*32,0,0,TAU);c.stroke();
    c.save();c.globalAlpha=rem*.48;c.strokeStyle=MINT;c.lineWidth=1.4;c.beginPath();c.ellipse(0,0,16+q*64,12+q*42,0,0,TAU);c.stroke();c.restore();
    for(let j=0;j<10;j++){const a=j*TAU/10+.15;line(c,Math.cos(a)*(8+q*22),Math.sin(a)*(6+q*18),Math.cos(a)*(14+q*42),Math.sin(a)*(10+q*32),j%2?MINT:HONEY,2);}
  }else if(['land','splash','slide','toss'].includes(e.type)){
    for(let j=0;j<9;j++){const a=-Math.PI*(j+1)/10;const r=q*(16+28*(j%3));const px=Math.cos(a)*r,py=Math.sin(a)*r+12*q*q;line(c,px,py,px+Math.cos(a)*4,py+Math.sin(a)*3,'#dcf2ff',1.4);}
  }else if(e.type==='swipe'){
    c.scale(e.face||1,1);
    c.beginPath();c.moveTo(2,-23);c.quadraticCurveTo(33,-38,66,-8);c.quadraticCurveTo(31,-26,2,-23);c.fillStyle=HONEY;c.fill();
    c.beginPath();c.moveTo(8,-23);c.quadraticCurveTo(33,-34,58,-11);c.quadraticCurveTo(31,-26,8,-23);c.fillStyle='#fff6d6';c.fill();
    for(let s=0;s<4;s++){const sx=22+s*11,sy=-28+s*4-q*8;oval(c,sx,sy,1.5*rem,1.5*rem,'#ffeaa8');}
  }else{
    c.lineWidth=1.8;c.strokeStyle=color;for(let j=0;j<8;j++){const a=j*TAU/8+.2;line(c,Math.cos(a)*(2+q*18),Math.sin(a)*(2+q*18),Math.cos(a)*(5+q*27),Math.sin(a)*(5+q*27),color,1.4);}
  }c.restore();
}
function speechBubble(c,anchorX,anchorY,label,accent,t,reduced,cam){
  if(!label)return;
  c.save();
  c.font='750 11.5px "Microsoft YaHei UI","PingFang SC",sans-serif';
  const tw=c.measureText(label).width;
  const bw=Math.max(88,Math.ceil(tw+24)),bh=26;
  const bob=reduced?0:Math.sin(t*5)*3.2;
  const minCenter=cam+12+bw*.5,maxCenter=cam+W-12-bw*.5;
  const bx=minCenter<=maxCenter?clamp(anchorX,minCenter,maxCenter):anchorX;
  const by=anchorY+bob;
  const tipX=clamp(anchorX,bx-bw*.5+12,bx+bw*.5-12);
  glow(c,bx,by-bh*.5,bw*.72,22,accent+'2c',accent+'00');
  c.beginPath();c.roundRect(bx-bw*.5,by-bh,bw,bh,8);
  c.fillStyle='rgba(9,20,30,.94)';c.fill();
  c.lineWidth=1.7;c.strokeStyle=accent;c.stroke();
  c.beginPath();c.moveTo(tipX-5.5,by-1);c.lineTo(tipX+5.5,by-1);c.lineTo(tipX,by+6.5);c.closePath();
  c.fillStyle='rgba(9,20,30,.94)';c.fill();
  c.beginPath();c.moveTo(tipX-5.5,by-.2);c.lineTo(tipX,by+6.5);c.lineTo(tipX+5.5,by-.2);
  c.strokeStyle=accent;c.lineWidth=1.5;c.stroke();
  lettering(c,label,bx,by-bh*.5+.5,11.5,'#fff7e8','center',750);
  c.restore();
}
class RainRenderer {
  constructor(canvas){
    this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});
    this.skies=new Map();this.camera=0;this.previousRoom=null;this.lastTime=0;
    this._hitStop=0;this._frozenT=0;this._shake=0;this._lastRelays=0;this._lastDamage=0;this._lastBridge=false;
    this._trails=[[],[],[]];this._puffs=[];this._catPrev=[{},{},{}];
    this._dmgFlash=0;this._bridgeFlash=0;
  }
  _spawnPuff(x,y,vx,vy,r,maxLife,col,alpha=.55){
    this._puffs.push({x,y,vx,vy,r,life:maxLife,maxLife,col,alpha});
    if(this._puffs.length>80)this._puffs.shift();
  }
  draw(game, time=0, opts={}){
    if(!game||!game.level)return;
    const c=this.c,room=game.roomIndex||0,level=game.level;
    // Time is a monotonic seconds value; room changes reset the camera immediately.
    const rawT=Number.isFinite(time)?time:0;
    const reduced=!!opts.reducedMotion;
    const touch=!!opts.touch;
    const celebrating=!!opts.celebrating;
    const celebrateTime=Number(opts.celebrateTime)||0;
    const delta=clamp(rawT-this.lastTime,0,.1);this.lastTime=rawT;
    const rect=this.canvas.getBoundingClientRect();
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const bw=rect.width>80?clamp(Math.round(rect.width*dpr),960,2560):960;
    const bh=Math.round(bw*9/16);
    if(Math.abs(this.canvas.width-bw)>8||Math.abs(this.canvas.height-bh)>8){
      this.canvas.width=bw;this.canvas.height=bh;
    }
    const focus=game.cats[game.active]||game.cats[0];
    const target=clamp(focus.x-(W*.48),0,Math.max(0,level.width-W));
    const relays=game.stats?.relays||0,dmg=game.damage||0,bridgeOn=!!game.gates?.bridge;
    if(this.previousRoom!==game||reduced){
      this.camera=target;this.previousRoom=game;
      this._hitStop=0;this._shake=0;this._frozenT=rawT;
      this._lastRelays=relays;this._lastDamage=dmg;this._lastBridge=bridgeOn;
      this._trails=[[],[],[]];this._puffs=[];
      this._catPrev=game.cats.map(k=>({grounded:!!k.grounded,x:k.x,y:k.y,stepDist:0,trailT:0,breathT:k.id*.55}));
      this._dmgFlash=0;this._bridgeFlash=0;
    }else{
      this.camera+=(target-this.camera)*(1-Math.exp(-delta*7));
      if(relays>this._lastRelays){this._hitStop=.04;this._frozenT=rawT;this._shake=Math.max(this._shake,3.5);}
      if(dmg>this._lastDamage){this._hitStop=.04;this._frozenT=rawT;this._shake=Math.max(this._shake,5.0);this._dmgFlash=.55;}
      if(bridgeOn&&!this._lastBridge){this._shake=Math.max(this._shake,4.0);this._bridgeFlash=.65;}
      this._lastRelays=relays;this._lastDamage=dmg;this._lastBridge=bridgeOn;
      if(this._hitStop>0)this._hitStop=Math.max(0,this._hitStop-delta);
      this._shake=Math.max(0,this._shake-delta*24);
      this._dmgFlash=Math.max(0,this._dmgFlash-delta);
      this._bridgeFlash=Math.max(0,this._bridgeFlash-delta);
    }
    const t=this._hitStop>0&&!reduced?this._frozenT:rawT;
    const shakeX=this._shake>0&&!reduced?Math.sin(rawT*95)*this._shake:0;
    const shakeY=this._shake>0&&!reduced?Math.cos(rawT*78)*this._shake*.6:0;
    const cam=Math.round(this.camera);
    c.setTransform(this.canvas.width/W,0,0,this.canvas.height/H,0,0);
    c.save();
    c.translate(shakeX,shakeY);
    if(!this.skies.has(room))this.skies.set(room,makeSky(room));
    c.drawImage(this.skies.get(room),-cam*.18,0);
    // Approach truss and snow-dusted canopy; active decks use crisp frosted edges.
    stationArchitecture(c,room,cam,t,reduced,level);
    c.save();c.translate(-cam,0);
    const visible=(x,w=0)=>x+w>cam-48&&x<cam+W+48;
    for(const p of game.platforms||[])if(p.kind!=='mover'&&visible(p.x,p.w))support(c,p);
    const exit=level.exit;tram(c,exit,room,t,game.exitCount>0,game.firstTrain,bridgeOn,reduced,Boolean(level.firstTrainSeconds));
    for(const l of level.ladders||[])if(visible(Math.min(l.topX??l.x,l.x),Math.abs((l.topX??l.x)-l.x)+20)&&(!l.gate||game.gates?.[l.gate]))ladder(c,l);
    for(const p of level.platforms||[]){
      if(!p.gate||game.gates?.[p.gate]||!visible(p.x,p.w))continue;
      c.save();c.setLineDash([5,5]);line(c,p.x,p.y,p.x+p.w,p.y,'#bca47c65',1.4);c.restore();
      for(const ex of [p.x,p.x+p.w]){box(c,ex-3,p.y-3,6,11,'#836f50');oval(c,ex,p.y,2,2,'#ffb574');}
    }
    for(const p of game.platforms||[])if(p.kind!=='mover'&&visible(p.x,p.w))platform(c,p,room);
    for(const m of game.movers||[])if(visible(m.x-30,m.w+Math.abs(m.dx||0)+60))moverPlatform(c,m,t);
    for(const cp of level.checkpoints||[]){
      const liveCp=(game.checkpoints||[]).find(z=>z.id===cp.id)||cp;
      if(visible(liveCp.x-20,40))checkpointPost(c,liveCp,t,reduced);
    }
    for(const g of game.giftPads||[])if(visible(g.x-24,48))giftPad(c,g,t);
    for(const item of game.collectibles||[])if(visible(item.x-24,48))collectible(c,item,t,reduced);
    const walls=Array.isArray(level.walls)?level.walls:(level.wall?[level.wall]:[]);
    for(const wall of walls){
      if(wall.blockGate&&game.gates?.[wall.blockGate])continue;
      if(!wall.blockGate&&game.gates?.bridge)continue;
      if(!visible(wall.x,wall.w))continue;
      if(wall.kind==='gateWall'){
        panel(c,wall.x,wall.y,wall.w,wall.h,'#293f4c','#f6c46d',3);
        for(let ky=wall.y+12;ky<wall.y+wall.h-8;ky+=18)box(c,wall.x+4,ky,wall.w-8,5,'#d99a4a');
        oval(c,wall.x+wall.w*.5,wall.y+wall.h*.5,4,4,'#ffd166');
      }else{
        panel(c,wall.x,wall.y,wall.w,wall.h,'#30444c','#677a77');
        for(let k=4;k<wall.w-3;k+=8)line(c,wall.x+k,wall.y+3,wall.x+k+2,wall.y+wall.h-3,'#172b36',2);
      }
    }
    for(const s of level.signs||[])if(visible(s.x)){
      const txt=s.text||'';const y=(s.y||320)-18;c.font='11px "Microsoft YaHei",sans-serif';
      const width=Math.min(218,Math.max(42,c.measureText(txt).width+20));
      line(c,s.x,y+8,s.x,y+23,'#384c56',2);panel(c,s.x-width/2,y-9,width,18,'#243740','#71857e',2);
      lettering(c,txt,s.x,y,10,'#dbdfc8');
    }
    if(level.reservation){const r=level.reservation;line(c,r.x,r.y-48,r.x,r.y,game.reservation?MINT:HONEY,2);poly(c,[r.x,r.y-49,r.x+18,r.y-49,r.x+12,r.y-42,r.x,r.y-42],game.reservation?MINT:HONEY);}
    for(const h of game.hazards||[])if(visible(h.x,h.w))scanner(c,h,t,reduced);
    for(const plateData of game.plates||[])if(visible(plateData.x,plateData.w))plate(c,plateData);
    for(const s of game.switches||[])if(visible(s.x,14))switchLever(c,s);
    for(const b of game.crates||[])if(visible(b.x,b.w))crate(c,b);
    if(game.boss)drawBoss(c,game.boss,t,reduced);

    // Subtle ground lantern pool beneath the currently controlled cat
    if(focus&&focus.hp>0&&visible(focus.x-60,120)){
      glow(c,focus.x,focus.y+1,58,13,ACCENT[focus.id]+'36',ACCENT[focus.id]+'00');
    }

    // Update & render cat trails + paw snow puffs / cold breath (render-only state)
    if(!reduced&&delta>0){
      for(const k of game.cats){
        const prev=this._catPrev[k.id]||(this._catPrev[k.id]={grounded:!!k.grounded,x:k.x,y:k.y,stepDist:0,trailT:0,breathT:k.id*.55});
        const trail=this._trails[k.id]||(this._trails[k.id]=[]);
        if(Math.hypot(k.x-prev.x,k.y-(prev.y??k.y))>120){trail.length=0;prev.stepDist=0;}
        const spd=Math.hypot(k.vx||0,k.vy||0);
        const fast=k.dash>0||k.slide>0||k.flight>0||spd>245;
        prev.trailT+=delta;
        if(fast&&prev.trailT>=.038){
          prev.trailT=0;
          trail.push({x:k.x,y:k.y,face:k.face||1,state:k.state||'run',phase:t*(k.state==='run'?11.2:6.1)+k.id*2.6,life:.20,maxLife:.20});
          if(trail.length>5)trail.shift();
        }
        for(let q=trail.length-1;q>=0;q--){
          trail[q].life-=delta;
          if(trail[q].life<=0)trail.splice(q,1);
        }
        if(k.grounded&&!prev.grounded){
          for(let p=0;p<5;p++)this._spawnPuff(k.x+(p-2)*6,k.y-1,(p-2)*26,-20-Math.abs(p-2)*8,3.2,.38,'#dceeff',.52);
        }else if(k.grounded&&k.state==='run'){
          prev.stepDist+=Math.abs(k.x-prev.x);
          if(prev.stepDist>=34){
            prev.stepDist=0;
            this._spawnPuff(k.x-(k.face||1)*10,k.y-1,-(k.face||1)*24,-18,2.6,.34,'#e4f3ff',.48);
          }
        }else{
          prev.stepDist=0;
        }
        prev.breathT+=delta;
        if(prev.breathT>=1.9&&k.hp>0){
          prev.breathT=0;
          this._spawnPuff(k.x+(k.face||1)*24,k.y-30,(k.face||1)*18,-14,2.8,.65,'#eaf6ff',.24);
        }
        prev.grounded=!!k.grounded;
        prev.x=k.x;
        prev.y=k.y;
      }
      for(let q=this._puffs.length-1;q>=0;q--){
        const pf=this._puffs[q];
        pf.life-=delta;
        if(pf.life<=0){this._puffs.splice(q,1);continue;}
        pf.x+=pf.vx*delta;pf.y+=pf.vy*delta;pf.vy+=55*delta;pf.r+=delta*3.5;
        const a=(pf.life/pf.maxLife)*pf.alpha;
        c.save();c.globalAlpha=a;oval(c,pf.x,pf.y,pf.r,pf.r*.75,pf.col);c.restore();
      }
    }

    const cats=game.cats.slice().sort((a,b)=>(a.id===game.active)-(b.id===game.active)||a.y-b.y);
    for(const k of cats){
      if(!visible(k.x-55,110))continue;
      if(!reduced){
        const tr=this._trails[k.id]||[];
        if(k.flight>0&&tr.length>0){
          c.save();c.strokeStyle=ACCENT[k.id]||MINT;c.lineCap='round';
          for(let ti=1;ti<=tr.length;ti++){
            const p0=tr[ti-1],p1=ti<tr.length?tr[ti]:k;
            if(Math.hypot(p1.x-p0.x,p1.y-p0.y)>110)continue;
            c.globalAlpha=(ti/(tr.length+1))*.48;
            c.lineWidth=2+(ti/(tr.length+1))*3.2;
            c.beginPath();c.moveTo(p0.x,p0.y-22);c.lineTo(p1.x,p1.y-22);c.stroke();
          }
          c.restore();
        }
        for(const g of tr){
          c.save();c.globalAlpha=(g.life/g.maxLife)*.26;
          c.translate(g.x,g.y);c.scale(g.face,1);
          const sp=sprite(k.id,g.state,g.phase);
          c.drawImage(sp,-142*.397,-163*.397,sp.width*.397,sp.height*.397);
          c.restore();
        }
      }
      drawCat(c,k,k.id,k.id===game.active,t,game.chip?.carrier===k.id,(game.risk||[]).includes(k.id),reduced,celebrating);
    }
    if(visible(exit.x,exit.w))catTreat(c,exit.x+exit.w*.5,exit.y,t,!!game.gates?.bridge,game.exitCount===3&&game.chip?.carrier>=0&&!!game.gates?.bridge,celebrating,celebrateTime,reduced);
    if(celebrating)celebrationBurst(c,exit.x+exit.w*.5,exit.y-48,celebrateTime,reduced);
    if(game.chip&&game.chip.carrier<0)chip(c,game.chip.x,game.chip.y-8);
    guide(c,game.trajectory,false);
    let primaryBubble=null;
    if(game.isTutorial&&!game.cleared&&!celebrating){
      const step=game.tutorialStep|0;
      let targetX=0,targetY=0,hintTag='',accent=HONEY,ringCat=null;
      if(step===0){
        ringCat=game.cats[0];
        hintTag=touch?'拖左摇杆 · 点「跳」!':'← → 移动 · 空格 跳！';
      }else if(step===1){
        ringCat=game.cats[2];
        hintTag=touch?'点下方 Boss 头像！':'按 [3] 切换 Boss！';
      }else if(step===2){
        ringCat=game.cats[2];
        hintTag=touch?'朝左点「接」接招！':'朝左按 [K] 站稳接招！';
      }else if(step===3){
        ringCat=game.cats[0];
        hintTag=touch?'切 Goldie 点「击」送过桥！':'切 [1] 按 [J] 送它过桥！';
      }else if(step===4){
        targetX=exit.x+exit.w*.5;targetY=exit.y-72;accent=MINT;
        hintTag=touch?'全员到齐点「互动」领猫条！':'全员到齐按 [E] 领猫条！';
      }
      if(ringCat){
        targetX=ringCat.x;targetY=ringCat.y-92;
        if(!reduced){
          const p=.7+.3*Math.sin(t*6);
          c.save();c.strokeStyle=accent;c.lineWidth=1.5;c.globalAlpha=.45*p;
          c.beginPath();c.ellipse(ringCat.x,ringCat.y+1,24+3*p,6,0,0,TAU);c.stroke();
          c.restore();
        }
      }
      if(hintTag){
        primaryBubble={catId:ringCat?ringCat.id:-1,x:targetX};
        speechBubble(c,targetX,targetY,hintTag,accent,t,reduced,cam);
      }
    }else if(!game.isTutorial&&!game.cleared&&!celebrating&&game.gates?.bridge&&game.exitCount===3&&game.chip?.carrier>=0){
      const bx=exit.x+exit.w*.5;
      primaryBubble={catId:-1,x:bx};
      speechBubble(c,bx,exit.y-72,touch?'点「互动」领猫条！':'按 [E] 领圣诞猫条！',MINT,t,reduced,cam);
    }
    const banter=game.banter;
    if(banter&&!celebrating&&!game.cleared&&banter.life>0){
      const speaker=game.cats[banter.catId];
      const blocked=primaryBubble&&(primaryBubble.catId===banter.catId||Math.abs((speaker?.x||0)-primaryBubble.x)<110);
      if(speaker&&!blocked&&visible(speaker.x-40,80)){
        speechBubble(c,speaker.x,speaker.y-88,banter.text,ACCENT[speaker.id]||HONEY,t,reduced,cam);
      }
    }
    if(!reduced)for(const e of game.effects||[])effect(c,e);
    c.restore();
    if(celebrating){
      c.save();
      const alpha=clamp(celebrateTime*4,0,1);
      c.globalAlpha=alpha;
      const stName=level.snowTitle||level.title;
      const isFinale=room===((window.RainLevels?.length||8)-1);
      const bannerTitle=game.isTutorial?'★ 雪夜教学通关 · 圣诞猫条到手！★':isFinale?'★ 全线圣诞广播送达 · 终极猫条！★':'★ '+stName+'通关 · 圣诞猫条到手！★';
      const bannerSub=game.isTutorial?'即将发车前往第一站 · 落雪候车台':'三只猫与录音芯片雪夜全员登车';
      panel(c,W*.5-195,58,390,56,'#0e202ce8',MINT,7);
      lettering(c,bannerTitle,W*.5,78,17.5,HONEY,'center',800);
      lettering(c,bannerSub,W*.5,100,11.5,'#c7f7e4','center',600);
      c.restore();
    }
    if(game.gustState&&game.gustState.phase!=='calm'){
      c.save();
      if(game.gustState.phase==='warn'){
        c.strokeStyle='rgba(190,235,255,.35)';c.setLineDash([8,8]);
        for(let gy=70;gy<H-40;gy+=64)line(c,0,gy,W,gy,'rgba(190,235,255,.32)',1.4);
        c.setLineDash([]);
        panel(c,W*.5-96,46,192,22,'rgba(14,32,46,.9)','#8edbd2',6);
        lettering(c,'⚠ 强风预警 · 按 K 接招稳住',W*.5,57,10.5,'#bfefff','center',700);
      }else if(game.gustState.phase==='blow'){
        for(let s=0;s<18;s++){
          const sy=48+(s*29)%(H-80),sx=reduced?(s*73)%W:mod(W-t*680+s*97,W+180)-90;
          line(c,sx,sy,sx+76,sy+6,'rgba(220,244,255,.42)',1.8);
        }
      }
      c.restore();
    }
    if(game.boss)drawBossHud(c,game.boss);
    const wind=level.wind??-.25;
    if(!reduced){
      const drift=t;
      for(let j=0;j<58;j++){
        const fg=j>=48;
        const z=fg?(0.88+(j-48)*0.02):(j%7)/7;
        const par=fg?.15:(.04+.04*z);
        const px=mod(j*83.731+drift*wind*(68+z*118)-cam*par,W+34)-17;
        const py=mod(j*37.17+drift*(44+z*66),H+28)-14;
        const rFlake=fg?(3.2+(j%3)*.65):(1.1+z*1.3);
        const aFlake=fg?(.09+((j%3)*.025)):(.20+.36*z);
        oval(c,px,py,rFlake,rFlake,'rgba(224,242,255,'+aFlake+')');
      }
      // Subtle cinematic edge vignette keeping center action crisp & bright
      const vig=c.createRadialGradient(W*.5,H*.5,H*.36,W*.5,H*.5,W*.66);
      vig.addColorStop(0,'rgba(5,11,18,0)');vig.addColorStop(1,'rgba(5,11,18,.28)');
      box(c,0,0,W,H,vig);
      if(this._dmgFlash>0||this._bridgeFlash>0){
        c.save();
        const col=this._dmgFlash>=this._bridgeFlash?`rgba(255,112,110,${(this._dmgFlash*.36).toFixed(3)})`:`rgba(128,225,201,${(this._bridgeFlash*.28).toFixed(3)})`;
        c.strokeStyle=col;c.lineWidth=18;c.strokeRect(0,0,W,H);
        c.restore();
      }
    }else{
      for(let j=0;j<24;j++){
        oval(c,mod(j*97.3,W),mod(j*53.1,H),1.2,1.2,'rgba(224,242,255,.26)');
      }
    }
    // Edge indicators keep a waiting party member findable after switching and scouting.
    for(const k of game.cats){
      const sx=k.x-cam;if(k.id===game.active||sx>=8&&sx<=W-8)continue;
      const left=sx<0,xx=left?12:W-12,yy=clamp(k.y-35,74,H-35);
      poly(c,[xx+(left?3:-3),yy-5,xx+(left?-4:4),yy,xx+(left?3:-3),yy+5],ACCENT[k.id]);
      lettering(c,String(k.id+1),xx+(left?11:-11),yy,12,ACCENT[k.id]);
    }
    c.restore();
  }
}
class GiftTossRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', { alpha: false });
    this.sky = null;
    this._smokes = [];
    this._trails = [];
    this._bellRipples = [];
    this._shake = 0;
    this._lastHit = new WeakMap();
    this._lastT = 0;
    this._smokeAcc = 0;
  }
  draw(game, opts = {}) {
    if (!game) return;
    const c = this.c, o = opts || {}, reduced = !!o.reducedMotion;
    const targets = game.targets || [];
    const origin = game.origin || { x: 118, y: 406 };
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = rect.width > 80 ? clamp(Math.round(rect.width * dpr), 960, 2560) : 960;
    const bh = Math.round(bw * 9 / 16);
    if (Math.abs(this.canvas.width - bw) > 8 || Math.abs(this.canvas.height - bh) > 8) {
      this.canvas.width = bw; this.canvas.height = bh;
    }
    const t = game.time || 0;
    const dt = t < this._lastT ? 0 : clamp(t - this._lastT, 0, .1);
    if (t < this._lastT || reduced) {
      this._smokes = []; this._trails = []; this._bellRipples = [];
      this._shake = 0; this._smokeAcc = 0;
    }
    this._lastT = t;
    const effW = game.effectiveWind ?? game.wind ?? 0;

    // Detect fresh hit impulses on chimneys/bell/train for micro camera shake & bell ripples
    if (!reduced) {
      for (let i = 0; i < targets.length; i++) {
        const tg = targets[i];
        if (!tg) continue;
        const prevA = this._lastHit.get(tg) || 0;
        const curA = tg.hitAnim || 0;
        if (curA > prevA + .05) {
          this._shake = Math.max(this._shake, i === 2 ? 3.8 : 2.8);
          if (i === 2) {
            for (let r = 0; r < 2; r++) this._bellRipples.push({ x: tg.x, y: tg.y, life: .65 - r * .12, maxLife: .65 });
          }
        }
        this._lastHit.set(tg, curA);
      }
      this._shake = Math.max(0, this._shake - dt * 18);
    }

    c.setTransform(this.canvas.width / W, 0, 0, this.canvas.height / H, 0, 0);
    c.save();
    if (!reduced && this._shake > 0) c.translate(Math.sin(t * 92) * this._shake, Math.cos(t * 76) * this._shake * .6);
    if (!this.sky) this.sky = makeSky(0);
    c.drawImage(this.sky, 0, 0);

    // Animated wind-gust ribbons (or calm golden floating sparks during calmTimer)
    if (!reduced) {
      c.save();
      if (game.calmTimer > 0) {
        for (let s = 0; s < 14; s++) {
          const sx = mod(s * 73 + Math.sin(t * 1.4 + s) * 20, W);
          const sy = mod(520 - (t * (24 + (s % 4) * 9) + s * 39), 430) + 60;
          c.globalAlpha = .38 + .25 * Math.sin(t * 4 + s);
          oval(c, sx, sy, 2.2, 2.2, s % 2 ? HONEY : MINT);
        }
      } else if (Math.abs(effW) > 0.08) {
        const dir = effW >= 0 ? 1 : -1;
        c.strokeStyle = 'rgba(186, 228, 245, .18)'; c.lineWidth = 1.4;
        for (let w = 0; w < 6; w++) {
          const wx = mod(w * 195 + t * effW * 260, W + 160) - 80;
          const wy = 92 + (w * 53) % 210;
          const len = 36 + Math.abs(effW) * 46;
          c.beginPath(); c.moveTo(wx, wy);
          c.quadraticCurveTo(wx + dir * len * .5, wy - 7, wx + dir * len, wy);
          c.stroke();
        }
      }
      c.restore();
    }

    // Snowy rooftop ground deck & distant cargo rail
    box(c, 0, 448, W, 6, '#587482');
    for (let x = 20; x < W; x += 28) box(c, x, 454, 8, 86, '#1a2b38');
    box(c, 0, 464, W, 76, gradient(c, 464, 540, [[0, '#13222e'], [1, '#09121b']]));

    // Left festive dispatch rooftop
    panel(c, 16, 406, 176, 134, '#243846', '#7ba49c', 6);
    box(c, 16, 405, 176, 5, '#e2f1fc');
    for (let x = 28; x < 180; x += 28) {
      oval(c, x, 415, 2.8, 2.8, ['#ffda77', '#ff7f7a', '#80e1c9'][Math.floor(x / 28) % 3]);
    }

    // Passing festive cargo train
    if (game.train?.active) {
      const tr = game.train;
      panel(c, tr.x, tr.y - tr.h, tr.w, tr.h, '#2a414e', tr.hit ? '#80e1c9' : '#ffd166', 6);
      box(c, tr.x + 8, tr.y - tr.h - 4, tr.w - 16, 5, tr.hit ? '#80e1c9' : '#ffcf6e');
      box(c, tr.x, tr.y - 8, tr.w, 6, '#c94c51');
      lettering(c, tr.hit ? '已进槽!' : '圣诞专列 +300', tr.x + tr.w * .5, tr.y - tr.h * .5, 11, '#fff3da', 'center', 700);
    }

    // Wind-reactive chimney smoke plumes & chimneys
    if (!reduced && dt > 0) {
      this._smokeAcc += dt;
      if (this._smokeAcc >= .13) {
        this._smokeAcc = 0;
        for (const ch of targets.slice(0, 2)) {
          if (!ch) continue;
          const cy = ch.y - ch.h * .5 - 6;
          this._smokes.push({
            x: ch.x + (Math.random() - .5) * 12,
            y: cy,
            vx: effW * 88 + (Math.random() - .5) * 10,
            vy: -38 - Math.random() * 14,
            r: 5 + Math.random() * 3,
            life: 1.55,
            maxLife: 1.55
          });
        }
        if (this._smokes.length > 48) this._smokes.splice(0, this._smokes.length - 48);
      }
      for (let i = this._smokes.length - 1; i >= 0; i--) {
        const s = this._smokes[i];
        s.life -= dt;
        if (s.life <= 0) { this._smokes.splice(i, 1); continue; }
        s.x += (s.vx * .4 + effW * 52) * dt;
        s.y += s.vy * dt;
        s.r += dt * 7.5;
        c.save();
        c.globalAlpha = (s.life / s.maxLife) * .28;
        oval(c, s.x, s.y, s.r, s.r * .78, '#d4e4ef');
        c.restore();
      }
    }

    for (const ch of targets.slice(0, 2)) {
      if (!ch) continue;
      const x = ch.x - ch.w * .5, y = ch.y - ch.h * .5;
      const glowRing = ch.hitAnim > 0;
      if (glowRing) glow(c, ch.x, y, 42, 30, '#ffd16666', '#ffd16600');
      // Warm flickering hearth firelight inside chimney rim
      const flick = reduced ? 1 : (.82 + .18 * Math.sin(t * 11 + ch.x));
      glow(c, ch.x, y - 3, ch.w * .62 * flick, 18, 'rgba(255,156,88,.42)', 'rgba(255,156,88,0)');
      const chH = Math.max(160, H - y + 4);
      panel(c, x + 6, y, ch.w - 12, chH, '#5a393c', '#201c2c', 3);
      // Subtle brick course lines anchored solidly into rooftop deck
      for (let by = y + 20; by < H; by += 14) {
        line(c, x + 8, by, x + ch.w - 8, by, 'rgba(26,18,24,.32)', 1);
      }
      panel(c, x, y - 4, ch.w, 12, '#7d4949', '#e5f2fc', 3);
      box(c, x + 2, y - 5, ch.w - 4, 3.5, '#e8f5ff');
      box(c, x + 8, y + 4, ch.w - 16, 4, glowRing ? MINT : HONEY);
      lettering(c, '+100', ch.x, y + 26, 10, '#ffe4aa', 'center', 700);
    }

    // Swinging golden bell & acoustic ripples
    const bell = targets[2];
    if (bell) {
      line(c, bell.baseX, 46, bell.x, bell.y - 16, '#87a5b3', 2);
      if (game.calmTimer > 0) glow(c, bell.x, bell.y, 44, 44, '#80e1c955', '#80e1c900');
      else if (bell.hitAnim > 0) glow(c, bell.x, bell.y, 38, 38, '#ffd16666', '#ffd16600');
      if (!reduced) {
        for (let i = this._bellRipples.length - 1; i >= 0; i--) {
          const rp = this._bellRipples[i];
          rp.life -= dt;
          if (rp.life <= 0) { this._bellRipples.splice(i, 1); continue; }
          const q = 1 - rp.life / rp.maxLife;
          c.save(); c.globalAlpha = (1 - q) * .72; c.strokeStyle = MINT; c.lineWidth = 1.8;
          c.beginPath(); c.ellipse(rp.x, rp.y, 18 + q * 54, 14 + q * 44, 0, 0, TAU); c.stroke();
          c.restore();
        }
      }
      poly(c, [bell.x - 16, bell.y + 12, bell.x + 16, bell.y + 12, bell.x + 10, bell.y - 14, bell.x - 10, bell.y - 14], '#f2b749', '#201c2c', 1.8);
      oval(c, bell.x, bell.y + 13, 4.5, 4.5, '#ffe89c');
      lettering(c, '铜铃 +180', bell.x, bell.y - 26, 10, game.calmTimer > 0 ? MINT : HONEY, 'center', 700);
    }

    // Active cat & trajectory preview
    const catId = game.activeCat || 0;
    const catModel = { x: origin.x, y: origin.y, face: 1, hp: 3, state: game.charging ? 'attack' : 'idle', grounded: true, invuln: 0, charging: false };
    drawCat(c, catModel, catId, true, t, false, false, reduced, false);

    // Aim arrow & predicted arc
    const ax = origin.x + 18, ay = origin.y - 24;
    const previewP = game.charging ? Math.max(0.22, game.charge || 0) : 0.62;
    const catProf = [{ sMin: 420, sSpan: 510, g: 1.0, w: 0.55 }, { sMin: 500, sSpan: 580, g: 0.85, w: 0.85 }, { sMin: 440, sSpan: 500, g: 0.94, w: 0.78 }][catId];
    const pSpd = catProf.sMin + catProf.sSpan * previewP;
    const aimAng = Number.isFinite(game.aimAngle) ? game.aimAngle : -0.68;
    let px = ax, py = ay, pvx = Math.cos(aimAng) * pSpd, pvy = Math.sin(aimAng) * pSpd;
    c.save();
    for (let k = 0; k < 12; k++) {
      const sdt = 0.055;
      pvx += effW * 145 * catProf.w * sdt;
      pvy += 920 * catProf.g * sdt;
      px += pvx * sdt; py += pvy * sdt;
      oval(c, px, py, 2.5 - k * .1, 2.5 - k * .1, game.charging ? '#ffd166cc' : '#80e1c988');
    }
    // Pulsing target reticle at end of trajectory preview arc
    if (px > 20 && px < W - 20 && py > 54 && py < H - 10) {
      const rp = reduced ? 1 : (.85 + .15 * Math.sin(t * 7));
      c.strokeStyle = game.charging ? HONEY : MINT; c.lineWidth = 1.4;
      c.beginPath(); c.arc(px, py, 8 * rp, 0, TAU); c.stroke();
      line(c, px - 12, py, px - 5, py, c.strokeStyle, 1.2);
      line(c, px + 5, py, px + 12, py, c.strokeStyle, 1.2);
      line(c, px, py - 12, px, py - 5, c.strokeStyle, 1.2);
      line(c, px, py + 5, px, py + 12, c.strokeStyle, 1.2);
    }
    if (game.charging) {
      panel(c, origin.x - 24, origin.y + 10, 48, 6, '#142530', '#ffd166', 2);
      box(c, origin.x - 22, origin.y + 12, 44 * (game.charge || 0), 2, HONEY);
    }
    c.restore();

    // Parcel ribbon sparkle trails
    if (!reduced && dt > 0) {
      for (const p of game.parcels || []) {
        this._trails.push({ x: p.x, y: p.y, r: p.boosted ? 4.2 : 3.2, life: .36, maxLife: .36, col: p.boosted ? MINT : HONEY });
      }
      if (this._trails.length > 90) this._trails.splice(0, this._trails.length - 90);
      for (let i = this._trails.length - 1; i >= 0; i--) {
        const tr = this._trails[i];
        tr.life -= dt;
        if (tr.life <= 0) { this._trails.splice(i, 1); continue; }
        c.save(); c.globalAlpha = (tr.life / tr.maxLife) * .55;
        oval(c, tr.x, tr.y, tr.r * (tr.life / tr.maxLife), tr.r * (tr.life / tr.maxLife), tr.col);
        c.restore();
      }
    }

    // Flying parcels
    for (const p of game.parcels || []) {
      c.save();
      c.translate(p.x, p.y); c.rotate(p.rot || 0);
      if (p.boosted) glow(c, 0, 0, 22, 22, '#80e1c977', '#80e1c900');
      panel(c, -11, -11, 22, 22, p.boosted ? '#389a8e' : '#d6454e', '#fff3dc', 4);
      box(c, -2.5, -11, 5, 22, '#ffd166');
      box(c, -11, -2.5, 22, 5, '#ffd166');
      c.restore();
    }

    if (!reduced) {
      for (const e of game.effects || []) effect(c, e);
      for (let j = 0; j < 48; j++) {
        const fg = j >= 40;
        const z = fg ? (.86 + (j - 40) * .02) : (j % 7) / 7;
        const sx = mod(j * 83.731 + t * effW * (75 + z * 115), W + 28) - 14;
        const sy = mod(j * 37.17 + t * (45 + z * 64), H + 28) - 14;
        const rf = fg ? (3.0 + (j % 3) * .55) : (1.1 + z * 1.2);
        const af = fg ? .10 : (.20 + .35 * z);
        oval(c, sx, sy, rf, rf, 'rgba(224,242,255,' + af + ')');
      }
    }

    for (const pop of game.popups || []) {
      const a = clamp(pop.life / (pop.maxLife || 1), 0, 1);
      c.save(); c.globalAlpha = a;
      lettering(c, pop.text, pop.x, pop.y - (1 - a) * 24, 13, pop.color || HONEY, 'center', 800);
      c.restore();
    }

    c.restore();

    // Top HUD strip inside canvas (outside shake transform so HUD never wobbles)
    panel(c, 16, 12, W - 32, 38, '#0c1d2ae0', '#608899', 8);
    lettering(c, '雪夜礼物投递屋', 30, 31, 13, HONEY, 'left', 800);
    lettering(c, '剩余 ' + Math.ceil(game.timeLeft || 0) + 's', 225, 31, 13, game.timeLeft <= 10 ? ROSE : '#eef6ff', 'center', 750);
    lettering(c, '得分 ' + (game.score || 0), 350, 31, 13, MINT, 'center', 800);
    lettering(c, '连击 ×' + (game.combo || 0), 475, 31, 12, game.combo >= 2 ? HONEY : '#b7ccd6', 'center', 700);
    const windStr = game.calmTimer > 0 ? '静风黄金 ' + game.calmTimer.toFixed(1) + 's' : (effW < -0.05 ? '← 逆风 ' : effW > 0.05 ? '→ 顺风 ' : '微风 ') + Math.abs(effW).toFixed(2);
    lettering(c, windStr, 650, 31, 12, game.calmTimer > 0 ? MINT : '#c7e3f5', 'center', 700);
    lettering(c, '[' + (catId + 1) + ' ' + NAMES[catId] + '] ↑↓调角 · J蓄力/二段', W - 28, 31, 11, ACCENT[catId], 'right', 650);

    if (game.finished) {
      panel(c, W * .5 - 190, H * .5 - 66, 380, 132, '#0c1e2cf0', HONEY, 10);
      lettering(c, '★ 投递屋时间到！圣诞礼盒送达 ★', W * .5, H * .5 - 32, 16, HONEY, 'center', 800);
      lettering(c, '总分 ' + game.score + ' · 最高连击 ×' + game.maxCombo + ' · 命中 ' + game.hits + '/' + game.shots, W * .5, H * .5 + 4, 13, '#eef6ff', 'center', 700);
      lettering(c, game.trainBonusHit ? '✓ 命中圣诞专列获得加时奖励！' : '切换三只猫可尝试不同弹道与声浪改道', W * .5, H * .5 + 34, 11, MINT, 'center', 650);
    }
  }
}
window.RainRenderer=RainRenderer;
window.GiftTossRenderer=GiftTossRenderer;
})();
