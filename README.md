# AfiaLink Médecin

AfiaLink Médecin est le portail web destiné aux professionnels de santé dans le prototype académique AfiaLink. Il permet de suivre les rendez-vous, communiquer avec les patients, consulter les dossiers partagés, produire des ordonnances et accéder au module documentaire MongagAI.

![Aperçu du portail médecin](docs/images/annexe_b_02_portail_medecin.png)

## Fonctionnalités principales

- tableau de bord et suivi des rendez-vous ;
- gestion du profil et des disponibilités du médecin ;
- messagerie et pièces jointes avec les patients suivis ;
- consultation des dossiers médicaux partagés ;
- création, export PDF et stockage des ordonnances ;
- consultation vidéo synchronisée avec l'application patient ;
- accès au module MongagAI pour la recherche documentaire sourcée.

## Technologies

- React 19 et TypeScript ;
- Vite ;
- React Router ;
- Supabase ;
- Recharts pour les visualisations ;
- jsPDF pour les ordonnances.

## Prérequis

- Node.js 20 ou version ultérieure ;
- npm ;
- un projet Supabase compatible ;
- une instance MongagAI facultative pour le module documentaire.

## Installation

```bash
git clone https://github.com/Tresorkaseka/afialink_doctor_web.git
cd afialink_doctor_web
npm ci
```

Créez la configuration locale :

```bash
copy .env.example .env
```

Sous macOS ou Linux :

```bash
cp .env.example .env
```

Lancez ensuite le serveur de développement :

```bash
npm run dev
```

## Configuration

| Variable | Rôle | Obligatoire |
|---|---|---|
| `VITE_SUPABASE_URL` | URL publique du projet Supabase | Oui |
| `VITE_SUPABASE_ANON_KEY` | Clé publique anonyme Supabase | Oui |
| `VITE_API_BASE_URL` | URL du backend MongagAI | Non |

Aucune clé de rôle de service ou clé privée ne doit être exposée dans une variable préfixée par `VITE_`.

## Vérification

```bash
npm run build
npm run lint
```

## Limites

Ce portail est un prototype académique fonctionnel. Les informations et réponses documentaires présentées dans l'interface assistent la consultation de sources ; elles ne remplacent ni le jugement du professionnel ni les procédures cliniques applicables.

## Auteur et droits

Projet développé par Trésor Kaseka dans le cadre d'un mémoire de fin de licence.

Tous droits réservés. Consultez [DROITS.md](DROITS.md).
