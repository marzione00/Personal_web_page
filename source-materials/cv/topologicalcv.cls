% topologicalcv.cls · il curriculum nella veste di Topological Manifolds
% https://www.mdctopologicalmanifolds.it/
%
% Caratteri: Chakra Petch per i titoli (cartella caratteri/), IBM Plex Sans per il testo e IBM Plex Mono per le date,
% entrambi già presenti in TeX Live e su Overleaf. Si compila con LuaLaTeX; la bibliografia con biber.
%
% Opzioni:  schermo  fondo nero e avorio, come il sito (predefinita)
%           stampa   fondo bianco, con le tinte che il sito usa nella lettura chiara
%
% Le tinte sono quelle dei temi del sito (src/hues.css): sistemi, informazione, quanti, terra, corpo.
\NeedsTeXFormat{LaTeX2e}
\ProvidesClass{topologicalcv}[2026/12/30 v1.0 Curriculum nella veste di Topological Manifolds]

\newif\ifcv@print
\DeclareOption{schermo}{\cv@printfalse}
\DeclareOption{stampa}{\cv@printtrue}
\DeclareOption*{\PassOptionsToClass{\CurrentOption}{article}}
\ProcessOptions\relax
\LoadClass[10pt,a4paper]{article}

\RequirePackage{iftex}
\ifpdftex
  \ClassError{topologicalcv}{Questo modello richiede LuaLaTeX}{Su Overleaf: Menu, Compiler, LuaLaTeX.}
\fi
\RequirePackage{fontspec,xcolor,graphicx,tikz,enumitem,fancyhdr,lastpage}

% ---------------------------------------------------------------- Colori
\ifcv@print
  \definecolor{bg}{HTML}{FFFFFF}
  \definecolor{panel}{HTML}{F6F4EF}
  \definecolor{ink}{HTML}{1E1A13}
  \definecolor{body}{HTML}{38332A}
  \definecolor{muted}{HTML}{615A4E}
  \definecolor{line}{HTML}{C5BDAC}
  \definecolor{sistemi}{HTML}{7C4700}
  \definecolor{informazione}{HTML}{006737}
  \definecolor{quanti}{HTML}{32558B}
  \definecolor{terra}{HTML}{006558}
  \definecolor{corpo}{HTML}{893826}
\else
  \definecolor{bg}{HTML}{0C0B09}
  \definecolor{panel}{HTML}{14120E}
  \definecolor{ink}{HTML}{ECE3CF}
  \definecolor{body}{HTML}{D0C9B9}
  \definecolor{muted}{HTML}{A69F8F}
  \definecolor{line}{HTML}{3B362B}
  \definecolor{sistemi}{HTML}{F0BB52}
  \definecolor{informazione}{HTML}{79D28D}
  \definecolor{quanti}{HTML}{7AABFC}
  \definecolor{terra}{HTML}{54D3C0}
  \definecolor{corpo}{HTML}{F98269}
\fi

% ---------------------------------------------------------------- Caratteri
\setmainfont{IBMPlexSans}[Extension=.otf,UprightFont=*-Regular,ItalicFont=*-Italic,
  BoldFont=*-SemiBold,BoldItalicFont=*-SemiBoldItalic]
\setsansfont{IBMPlexSans}[Extension=.otf,UprightFont=*-Regular,ItalicFont=*-Italic,
  BoldFont=*-SemiBold,BoldItalicFont=*-SemiBoldItalic]
\setmonofont{IBMPlexMono}[Extension=.otf,UprightFont=*-Regular,ItalicFont=*-Italic,
  BoldFont=*-Medium,BoldItalicFont=*-MediumItalic]
\newfontfamily\titlefont{ChakraPetch}[Path=caratteri/,Extension=.ttf,UprightFont=*-SemiBold,BoldFont=*-Bold]

\newcommand\namefont{\titlefont\fontsize{46}{43}\selectfont}
\newcommand\sectionfont{\titlefont\fontsize{17}{20}\selectfont}
\newcommand\subsectionfont{\titlefont\fontsize{11.5}{14}\selectfont}
\newcommand\eventfont{\bfseries\fontsize{10.2}{13.4}\selectfont}
\newcommand\textfont@cv{\fontsize{9.4}{13.2}\selectfont}
\newcommand\labelfont{\ttfamily\fontsize{8}{13.4}\selectfont}
\newcommand\smallfont{\fontsize{8.4}{12}\selectfont}

% ---------------------------------------------------------------- Pagina
% Una colonna stretta a sinistra per le date e le voci, una larga per il testo: la griglia degli elenchi del sito.
\newlength\metawidth \setlength\metawidth{38mm}
\newlength\cvside    \setlength\cvside{17mm}
\newlength\fulltext
\RequirePackage[a4paper,left=55mm,right=17mm,top=24mm,bottom=14mm,headheight=7mm,headsep=7mm,footskip=8mm]{geometry}
\setlength\fulltext{\dimexpr\textwidth+\metawidth\relax}
\setlength\parindent{0pt}
\setlength\parskip{0pt}
\raggedbottom
\hyphenpenalty=10000 \exhyphenpenalty=10000 \emergencystretch=3em
\clubpenalty=10000 \widowpenalty=10000
\setlist{leftmargin=4.2mm,labelsep=2mm,nosep,topsep=1pt}
\setlist[itemize]{label={\color{muted}\rule[.45ex]{3.2pt}{3.2pt}}}

\newcommand\doclabel{Curriculum vitae}
% Il nome in testa alle pagine dalla seconda in poi: sulla prima c'è già, in grande.
\newcommand\cv@running{\ifnum\value{page}>1\relax{\titlefont\fontsize{10}{10}\selectfont\color{ink}\MakeUppercase{\cv@name}}\fi}
\pagestyle{fancy}
\fancyhf{}
\renewcommand\headrulewidth{0pt}
\fancyhfoffset[L]{\metawidth}
\fancyhead[L]{\cv@running}
\fancyhead[R]{\labelfont\color{muted}\doclabel\hspace{4mm}{\color{ink}\thepage}/\pageref*{LastPage}}
\renewcommand\headrule{\vskip 6pt{\color{line}\hrule height .5pt width \headwidth}}

% Tutta la larghezza della pagina, colonna delle date compresa.
\newenvironment{fullwidth}
  {\par\begin{list}{}{\leftmargin=-\metawidth\rightmargin=0pt\topsep=0pt\partopsep=0pt\parsep=0pt\itemsep=0pt\listparindent=0pt\itemindent=0pt}\item\relax}
  {\end{list}}

% ---------------------------------------------------------------- Intestazione
\newcommand\name[1]{\def\cv@name{#1}}
\newcommand\firstname[1]{\def\cv@first{#1}}
\newcommand\lastname[1]{\def\cv@last{#1}}
\newcommand\tagline[1]{\def\cv@tagline{#1}}
\newcommand\photo[1]{\def\cv@photo{#1}}
\newcommand\contacts[1]{\def\cv@contacts{#1}}
% \contact{voce}{testo}[indirizzo]
\NewDocumentCommand\contact{m m o}{%
  \makebox[17mm][l]{\labelfont\color{muted}#1}%
  {\smallfont\color{ink}\IfNoValueTF{#3}{#2}{\href{#3}{#2}}}\par}
\newcommand\makecvheader{%
  \begin{fullwidth}%
    \begin{minipage}[b]{\dimexpr\linewidth-54mm\relax}\raggedright
      {\namefont\color{ink}\MakeUppercase{\cv@first}\\\MakeUppercase{\cv@last}\par}
      \vskip 4.5mm
      {\fontsize{11}{15.5}\selectfont\color{body}\cv@tagline\par}
      \vskip 4.5mm
      \cv@contacts
    \end{minipage}\hfill
    \begin{tikzpicture}[baseline=(current bounding box.south)]
      \node[draw=line,line width=.5pt,fill=panel,inner sep=1.8mm]{\includegraphics[width=43.5mm]{\cv@photo}};
    \end{tikzpicture}\par
  \end{fullwidth}}

% ---------------------------------------------------------------- Sezioni e voci
% Un filetto separa le voci. Dopo un titolo non serve: lo dice \ifcv@first.
\newif\ifcv@first
\newcommand\cv@line{\vbox to .4pt{\hbox to 0pt{\hskip-\metawidth\color{line}\vrule height .4pt width \fulltext\hss}\vss}}
\newcommand\cv@rule[2]{\par\nobreak\vskip#1\relax\nointerlineskip\cv@line\nobreak\nointerlineskip\vskip#2\relax}
% Fra due voci il filetto è uno spazio elastico: se la pagina finisce lì, scompare.
\newcommand\cv@softrule[2]{\vskip#1\relax\nobreak\cleaders\cv@line\vskip.41pt\nobreak\vskip#2\relax\nointerlineskip}
% Ogni voce resta unita; la pagina può finire soltanto prima di un titolo o di un filetto.
\newcommand\cvsection[1]{%
  \par\penalty0\addvspace{8mm}%
  \noindent\hskip-\metawidth\pdfbookmark[1]{#1}{cv.\detokenize{#1}}{\sectionfont\color{ink}\strut#1\strut}%
  \cv@rule{.9mm}{2.8mm}\nobreak\global\cv@firsttrue}
\newcommand\cvsubsection[1]{%
  \par\ifcv@first\nobreak\else\penalty-20\addvspace{5mm}\fi
  % Un titolo su due righe non si divide fra due pagine.
  {\def\\{\strut\par\nobreak\noindent\strut}\noindent\subsectionfont\color{ink}\strut#1\strut\par}\nobreak\vskip 1mm\nobreak\global\cv@firsttrue}
\newcommand\cv@between{%
  \par\ifcv@first\global\cv@firstfalse\nobreak\else\penalty0\cv@softrule{1.65mm}{1.65mm}\fi}
% \cvevent[tema]{titolo}{ente}{date}{luogo}: date e luogo nella colonna stretta; il testo che segue resta in quella larga
\NewDocumentCommand\cvevent{O{muted} m m m m}{%
  \cv@between
  \noindent\strut\llap{\rlap{\labelfont\color{#1}#4}%
    \if\relax\detokenize{#5}\relax\else
      \smash{\raisebox{-13.4pt}{\parbox[t]{34mm}{\leavevmode\raggedright\smallfont\color{muted}#5}}}\hspace{4mm}\hspace{-\metawidth}\fi
    \hspace{\metawidth}}%
  {\eventfont\color{ink}#2\par}\nobreak
  \if\relax\detokenize{#3}\relax\else{\noindent\textfont@cv\color{body}#3\par}\nobreak\fi}
% \cvrow[tema]{voce}{contenuto}: titolo nella colonna stretta, testo in quella larga
\NewDocumentCommand\cvrow{O{ink} m m}{%
  \cv@between
  \noindent\llap{\parbox[t]{\metawidth}{\leavevmode\raggedright\titlefont\fontsize{10}{13.2}\selectfont\color{#1}%
    \rightskip=5mm plus 1fil\relax#2\strut\par}}%
  \parbox[t]{\linewidth}{\leavevmode\raggedright\textfont@cv\color{body}\ignorespaces#3\ifhmode\strut\par\fi}\par}
\newcommand\cvtag[1]{%
  \tikz[baseline=(t.base)]\node[draw=line,fill=panel,line width=.5pt,inner xsep=2mm,inner ysep=1.25mm,
    text height=1.5ex,text depth=.35ex,font=\ttfamily\fontsize{8}{9}\selectfont,text=body](t){#1};\hspace{1.4mm}\allowbreak}
\newenvironment{cvtags}{\fontsize{8}{19}\selectfont\ignorespaces}{\unskip\unpenalty\unskip}
% \cvskill{voce}{livello da 0 a 5}
\newcommand\cvskill[2]{%
  \makebox[24mm][l]{\color{ink}#1}%
  \foreach \n in {1,...,5}{\ifnum\n>#2\relax{\color{line}\rule{2.6mm}{2.6mm}}\else{\color{ink}\rule{2.6mm}{2.6mm}}\fi\hspace{1mm}}%
  \hspace{2mm}{\labelfont\color{muted}#2/5}\par}
% \cvquote{testo}{autore}
\newcommand\cvquote[2]{%
  \begin{tikzpicture}[baseline=(q.north)]
    \node[inner sep=0,outer sep=0,text width=\dimexpr.5\fulltext-9mm\relax,align=left](q){%
      {\itshape\fontsize{8.7}{12.6}\selectfont\color{body}#1\par}\vskip 1.4mm{\labelfont\color{muted}#2}};
    \draw[line width=1.4pt,ink]([xshift=-3.6mm]q.north west)--([xshift=-3.6mm]q.south west);
  \end{tikzpicture}}

% ---------------------------------------------------------------- Pubblicazioni
\RequirePackage[backend=biber,style=ieee,sorting=ydnt,maxbibnames=6,minbibnames=3,dashed=false]{biblatex}
% Il proprio nome in evidenza e l’anno nella colonna stretta, con la tinta del tema scritta in keywords.
\newcommand\cv@theme{\ifkeyword{sistemi}{sistemi}{\ifkeyword{informazione}{informazione}{\ifkeyword{quanti}{quanti}{muted}}}}
\newcommand\cv@pubcolor{%
  \ifkeyword{sistemi}{\color{sistemi}}{\ifkeyword{informazione}{\color{informazione}}{\ifkeyword{quanti}{\color{quanti}}{\color{muted}}}}}
% Uno spazio nel cognome si scrive \bibnamedelima: \myname{De\bibnamedelima Corato}
\newcommand\myname[1]{\def\cv@me{#1}}
\renewcommand*\mkbibnamefamily[1]{\ifdefstrequal{\namepartfamily}{\cv@me}{{\bfseries\color{ink}#1}}{#1}}
\renewcommand*\mkbibnamegiven[1]{\ifdefstrequal{\namepartfamily}{\cv@me}{{\bfseries\color{ink}#1}}{#1}}
\renewcommand\bibsetup{\interlinepenalty=10000 \widowpenalty=10000 \clubpenalty=10000 }
\newcommand\cv@betweenpubs{\endgraf\ifcv@first\global\cv@firstfalse\nobreak\else\penalty0\addvspace{1.5mm}\fi}
\defbibheading{sezione}{\cvsubsection{#1}}
\defbibenvironment{bibliography}{\endgraf}{\endgraf}{\cv@betweenpubs\noindent\strut\llap{\makebox[\metawidth][l]{\labelfont\cv@pubcolor\printfield{year}}}\textfont@cv\color{body}}
\DeclareFieldFormat{labelnumberwidth}{}
\AtEveryBibitem{\clearfield{url}}

\RequirePackage[hidelinks,unicode]{hyperref}
\urlstyle{same}
% Il fondo sporge di poco dal foglio, perché nessun lettore di PDF lasci un filo bianco sul bordo.
\newcommand\cv@rain{cascata}
\AddToHook{shipout/background}{%
  \put(-2bp,\dimexpr-\paperheight-2bp\relax){\color{bg}\rule{\dimexpr\paperwidth+4bp\relax}{\dimexpr\paperheight+4bp\relax}}%
  \ifcv@print\else\IfFileExists{\cv@rain.pdf}{%
    \put(0,-\paperheight){\includegraphics[page=\ifodd\value{page}1\else2\fi,width=\paperwidth]{\cv@rain}}}{}\fi}
\AtBeginDocument{\color{body}\textfont@cv\raggedright\frenchspacing}
\endinput
