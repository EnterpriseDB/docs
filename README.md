<img src="static/icons/edb-docs-logo-disc-dark.svg" alt='EDB Docs' width="200">

![Deploy Main to Netlify](https://github.com/EnterpriseDB/docs/workflows/Deploy%20Main%20to%20Netlify/badge.svg)
![Deploy Develop to Netlify](https://github.com/EnterpriseDB/docs/workflows/Deploy%20Develop%20to%20Netlify/badge.svg)
![Update PDFs on Develop](https://github.com/EnterpriseDB/docs/workflows/Update%20PDFs%20on%20Develop/badge.svg)

This repo contains the React/Gatsby application that powers [the EDB Docs website](https://www.enterprisedb.com/docs/). The site pulls [Markdown](https://www.markdownguide.org/) content from several repos in a process called "sourcing", and then renders it all into high-performance markup. You can install the application on your local computer for easy editing, viewing, and eventually publishing to the GitHub repo.

## MacOS Installation

We recommend using MacOS to work with the EDB Docs application.

1. Install [Homebrew](https://brew.sh/), if it's not already installed. (Use `brew -v` to check.)

1. Install NodeJS, Git and Git-LFS using Homebrew with `brew install node git git-lfs`
   (Some or all of these may already be installed - check using `node --version`, `git --version` and `git-lfs --version`)

1. Initialize Git-LFS (if newly installed) using `git lfs install`

1. Set up an SSH key in GitHub, if you haven't done so already. (Go to [GitHub's SSH Keys page](https://github.com/settings/keys) to check.) If you don't have an SSH Key set up yet, you'll need to set one up to authenticate you to GitHub. See [GitHub's SSH docs](https://docs.github.com/en/github-ae@latest/github/authenticating-to-github/generating-a-new-ssh-key-and-adding-it-to-the-ssh-agent) for more information.

1. Clone the [EDB Docs GitHub repo](https://github.com/EnterpriseDB/docs) to your local machine using [GitHub Desktop](https://desktop.github.com/), or via the Terminal with `git clone https://github.com/EnterpriseDB/docs.git`

1. Navigate to the cloned repo directory in your Terminal, if you haven't already done so.

1. Create a `.env.development` file: `cp env.development.example .env.development`.

At this point you have a couple options.

- [**Preview the docs locally**](#preview-the-docs-locally)

  This is the preferred set up method. Choose this option if you just want to make updates to documentation and see them as you write. It needs only Docker and Node (for `npm run`); there's nothing to install with npm.

- [**Set up a full development environment**](#set-up-a-full-development-environment)

  Choose this option if you are an advanced user and need to make more in depth changes to the docs application, such as new functionality.

### Preview the docs locally

The preview runs the new (Docusaurus) build of the docs site in Docker, against your checkout. It shows the site as it will be published, and updates a page within moments of saving the file. It works on macOS and Linux (and on Windows inside WSL).

#### Before the first start (once)

1. Install Docker Desktop. [Follow the directions below.](#install-docker-using-homebrew)

1. Give Docker at least 10 GB of memory: in Docker Desktop, open **Settings** > **Resources**, set **Memory limit** to 10 GB or more, and select **Apply & restart**. (The default is half your Mac's memory, which is 8 GB on a 16 GB Mac. The preview runs with less, but more slowly.)

1. Install the GitHub CLI, if you don't have it: `brew install gh` (or see [cli.github.com](https://cli.github.com)).

1. Log Docker in to the GitHub container registry, so it can download the preview's image. The image is internal to the EnterpriseDB GitHub organization. From your clone of this repo, run:

   ```shell
   npm run login-preview
   ```

   It walks you through it:

   - If the GitHub CLI isn't logged in, or its login can't read packages, it opens your browser to sign in to GitHub and approve the GitHub CLI (with the `read:packages` permission). If GitHub asks you to authorize it for EnterpriseDB (single sign-on), authorize that too; if you miss it, the script prints the link to do it.
   - Then it logs Docker in to `ghcr.io` with your GitHub CLI login. It never shows or asks for the token. Docker remembers the login (on a Mac, in your keychain), so you don't do this again unless the login stops working.

   <details><summary>Logging in without the GitHub CLI</summary>

   1. Create a token (classic) at [github.com/settings/tokens/new](https://github.com/settings/tokens/new?scopes=read:packages&description=EDB%20docs%20preview), with the `read:packages` scope only, and an expiration date that suits you. Copy it. (The icons token from [Prepare your environment to download icons](#prepare-your-environment-to-download-icons), the `NPM_TOKEN` in your `.env.development`, has the same scope: you can use it instead.)
   1. On [your tokens page](https://github.com/settings/tokens), select **Configure SSO** next to the token, then **Authorize** next to EnterpriseDB.
   1. Run `docker login ghcr.io -u <your GitHub username>`, and paste the token when it asks for a password.

   </details>

#### Start, stop and update

From your clone of this repo:

- `npm run start` downloads the newest preview image, starts it, and waits until it's ready. Then open [http://localhost:3000/docs/](http://localhost:3000/docs/).
- `npm run stop` stops it.
- `npm run logs` shows what it's doing (press `ctrl`+`c` to stop following; the preview keeps running).
- `npm run status` says whether it's running, and what it's doing.
- `npm run update-preview` updates it to the newest build tools (see below).
- `npm run start -- --port 3001` uses another port than 3000 (then open `http://localhost:3001/docs/`). The preview remembers it for later starts and updates; `npm run start -- --port 3000` goes back.

What to expect:

- **The first start** downloads the image (a few minutes), then reads the whole site's content (about 2 minutes) before the first page appears. Later starts are quicker (about 20 seconds), since the preview keeps its work in Docker volumes between runs.
- **The first time you open a page of a product** (PGD, EPAS, ...), the preview starts a server for that product, which takes a few seconds; you see a waiting page meanwhile. It serves a product's latest version. A couple of products' servers stay running; opening another stops the one used least recently.
- **When you save a file,** the page reloads by itself, usually within a second or two.
- **The status box** in the bottom-left corner of every page shows what the preview is doing: reading changes, problems in the files you just edited (lint findings, links that reach no page), and errors that stop a page from building. Select it for the details.
- It follows your checkout: switching branches updates the preview too.

**Updates.** The preview checks every few hours whether newer build tools have been published. When they have, the status box and `npm run logs` say *build tools update available: run npm run update-preview*. Run that: it downloads the new image and restarts the preview. New build tools reread the content (about 2 minutes), but the preview's other work is kept. `npm run start` also gets the newest image each time.

The preview runs one at a time, from whichever checkout started it (docs or docs-editorial): starting it from another checkout switches it there.

#### Resolving issues with the preview

- **"Docker isn't logged in to ghcr.io, or your login can't read the preview image".** Run `npm run login-preview` again ([login steps](#before-the-first-start-once)). If it says GitHub doesn't show you the preview image, your account may not have access yet: ask in the docs team channel.
- **"Port 3000 is in use by another program".** Something else on your Mac already answers at `localhost:3000` (another preview or dev server, say), so the browser wouldn't reach this one. Stop it, or use the port the message suggests: `npm run start -- --port 3001`.
- **"Docker isn't running".** Start Docker Desktop, wait until it says it's running, and run `npm run start` again.
- **Docker has less than 10 GB of memory.** `npm run start` warns about it. Raise it as in [the first steps](#before-the-first-start-once). Signs of too little memory: product servers restarting often, or the preview stopping by itself (`npm run status` says it isn't running).
- **Edits don't reach the page.** If `npm run logs` doesn't show `changed file(s)` when you save, your file sharing isn't delivering file events. Restart the preview polling for changes instead:

  ```shell
  npm run stop
  CHOKIDAR_USEPOLLING=1 npm run start
  ```

- **Port 3000 is in use.** Stop whatever uses it, or run the preview on another port: `DOCS_PREVIEW_PORT=3001 npm run start`, then open `http://localhost:3001/docs/`.
- **An error that says the content needs newer build tools** (a registry or schema error on content that looks right): run `npm run update-preview`.
- **Starting over.** `npm run stop`, then `docker volume rm edb-docs-preview_work edb-docs-preview_cache` deletes the preview's work, and the next start begins from scratch.
- The checkout must be a normal clone: the preview reads its `.git` directory, which a `git worktree` doesn't have.

#### The Gatsby quickstart (until the cutover)

The current production site is still built with Gatsby, and its Docker quickstart stays available until the site moves to the new build, for comparing the two:

1. If you're a member of the EnterpriseDB Github Org, [follow the instructions below](#prepare-your-environment-to-download-icons) to enable icons in the docs application.

1. Run `npm run gatsby:start`. The application starts in the background and takes a few minutes to load.

1. You can view logs and monitor the startup process by running `npm run gatsby:logs`. Once it's finished it can be accessed at [http://localhost:8000/](http://localhost:8000).

- `npm run gatsby:stop` — Stop the dev server

- `npm run gatsby:logs` — View logs from the server, to exit the logs press `ctrl`+`c`

- `npm run docker:rebuild` — rebuild the images used for the dev container

- To run the server on a different port, change the `PORT` config in `.env.development` and restart the dev server

If you find that the container crashes frequently or see that your container has exited with code 137, increase Docker's memory as described for the preview above.

If you are still experiencing errors or other issues with the site, try the following in the project folder:

1. `npm run gatsby:stop` then `npm run gatsby:start` to restart the docker container

1. `npm run docker:rebuild` then `npm run gatsby:stop` and `npm run gatsby:start` to rebuild and restart the container

### Install Docker using Homebrew

You will need to follow these instructions if you want to preview the docs locally, or build PDFs locally.

```shell
brew install --cask docker
```

If you get a message saying that you already have Docker installed, check which version is installed using these commands:

```shell
brew ls --formula docker
brew ls --cask docker
```

If the first command yields results, enter the following command to uninstall the formula version and to install the cask version:

```shell
brew uninstall -f docker && brew install --cask docker
```

### Prepare Your Environment to Download Icons

These instructions are for members of the EnterpriseDB Github Org only. The icons we are using are not free, and so cannot be distributed as part of the open source docs repository. You'll want to follow these steps so that icons are pulled to the docs application instead of placeholder icons.

1. Create a Github token which can pull private packages. [You can learn how to do that here.](https://docs.github.com/en/github/authenticating-to-github/keeping-your-account-and-data-secure/creating-a-personal-access-token)

   - The minimum scope the token requires is `read:packages`

   - Make sure to enable SSO for your token or it may not work correctly

1. Once you have that token, update your `.env.development` file with this line: `NPM_TOKEN=your-token-here`. That will be utilized in the NPM_TOKEN variable in the .npmrc file.

### Set Up a Full Development Environment

1. Install [Node.js version 20 LTS](https://nodejs.org/en/download/).

   - If you already have Node installed, you can verify your version by running `node -v` in the cloned repo directory.

   - If you already have a different version of Node installed, you may want to consider using Node Version Manager (NVM) for a simpler way to manage multiple versions of Node.js. Follow the [directions to install NVM](https://github.com/nvm-sh/nvm#installing-and-updating), then run `nvm install` in the cloned repo directory, followed by `nvm use` which will auto-detect the correct version of Node.js to use (currently 20 LTS).

1. Install Python 3 with `brew install python3`, if it's not already installed. (Use `python3 -V` to check that you have version 3.11 or higher.) Python is not needed for the core Gatsby system, but is required by several source scripts.

1. NPM 10 is the package manager we're using for this project.

   - run `npm -v` to ensure you are using the correct version of npm. If you do not have version 10, you can run `npm install -g npm@10` to install it.

   - NPM may fail with a permissions related issue. To fix that, ensure that your user account owns the required directory: `sudo chown -R $(whoami) /usr/local/lib/node_modules`

1. If you're a member of the EnterpriseDB Github Org, [follow the instructions above](#prepare-your-environment-to-download-icons) to enable icons in the docs application.

1. In order to ensure environmental variables are properly set, [install direnv](https://direnv.net/#getting-started) and run `direnv allow .`

1. Configure npm by running `npm run setup`. This will copy your NPM_TOKEN into .npmrc and then install all required files.

1. And finally, you can start up the site locally with `npm run develop`, which should make it live at `http://localhost:8000/`. Huzzah!

#### Resolving issues in the Full Dev Environment

If you experience errors or other issues with the site, try the following in the project folder:

1. `rm -rf node_modules` to clean out installed JavaScript packages
1. `npm install` to reinstall JavaScript packages
1. `npm run clean` to clean up Gatsby cache
1. `npm run develop` to start the development environment again. Keep in mind this will take longer than usual as Gatsby will need to rebuild everything.

### Building Local PDFs (optional)

To build PDFs locally, you'll need to use a Docker container.

1. Install Docker on your mac. [Follow the direction above.](#install-docker-using-homebrew)

1. Start the Docker app. You can tell whether Docker has started or not by looking at your menu bar icons, you should see a whale with containers on its back:

   ![Docker Whale](https://cdn.icon-icons.com/icons2/2248/PNG/32/docker_icon_138669.png)

1. Create the Docker image (optional):

   ```shell
   npm run pdf:rebuild-docker-image
   ```

1. Run the following command inside the docs project to create a PDF:

   ```shell
   npm run pdf:build product_docs/docs/<product_folder>/<version>
   ```

   For example, to build a PDF for the EPAS 13 documentation:

   ```shell
   npm run pdf:build product_docs/docs/epas/13
   ```

### Converting RST to MDX (optional)

If you need to run parts of the RST to MDX conversion pipeline, you'll need to install `pandoc`, a general purpose document conversion tool. This can also be installed with homebrew - `brew install pandoc`.

## Windows Installation

If you are a Windows user, you can work with Docs without installing it locally by using a Docker container and VSCode. See [Working on Docs in a Docker container using VSCode](README_DOCKER_VSCODE.md)

## Sources

- Advocacy (`/advocacy_docs`, always loaded)

- EDB Product Docs (`/product_docs`)

  - For a list of these sources, see [product_docs/docs](https://github.com/EnterpriseDB/docs/tree/develop/product_docs/docs)

### Configuring Which Sources are Loaded

By default, all document sources will be loaded into the app during development. It's possible to set up a configuration file, `dev-sources.json`, to only load specific sources, but this is not required.

#### `npm run config-sources`

Run `npm run config-sources` to setup your `dev-sources.json` file. This file tells Gatsby which sources to load. The script is interactive!

Alternatively, you can setup your `dev-sources.json` file manually by copying `dev-sources.sample` to `dev-sources.json`, and editing as desired. The sample file will source everything by default.

### Types of Sources

**Advocacy Docs** are tutorial content, getting-started material, and anything that is about a subject matter area, but not explicitly tied to a product version.

**Product Docs** are versioned documentation for products. They follow a slightly stricter file structure to allow for version switching and other features.

More details can be found on the [Adding New Sources](README_ADDING_NEW_SOURCES.md) page.

### Adding New Sources

See [Adding New Sources](README_ADDING_NEW_SOURCES.md) for a guide to choosing a source type, adding the files, and other configuration.

## Development

All changes should have a pull request opened against the default branch, `develop`. To generate [draft deployments](#draft-deployments) for the branch, add the `deploy` label to the pull request: a new deployment at a unique URL will be produced every time changes are pushed to the branch. Note: GitHub must be able to merge the branch cleanly in order for this to work; if there are conflicts shown on the pull request, resolve them in order to obtain a new draft deployment.

When a PR is merged into the `develop` branch, the result will be deployed to the [staging](#staging) environment.

To deploy to production, create a pull request merging `develop` into `main`. When that PR is merged, `main` will automatically build and deploy to the production site.

### Environment Details

Deployments of the site use the `build-sources.json` file to determine which sources need to be loaded. All environments are continuously deployed - new commits to relevant branches will trigger a build of the associated environment. The builds are done using Github Actions, so you can view deployment progress by clicking the "Actions" tab.

#### Staging

Staging is hosted on Netlify, and is built from the `develop` branch. The build and deployment process is handled by the `deploy-develop.yml` GitHub workflow.

Staging environment URL: https://edb-docs-staging.netlify.app/docs/

#### Production

Production is hosted on Netlify, and is built from the `main` branch. The build and deployment process is handled by the `deploy-main.yml` GitHub workflow. The production deployment process will update the search index on Algolia.

Production environment URL: https://www.enterprisedb.com/docs

#### Draft deployments

Review builds are automatically created for pull requests when the `deploy` tag is added. The build and deployment process is handled by the `deploy-draft.yml` GitHub workflow. Draft builds are [a Netlify feature](https://docs.netlify.com/cli/get-started/#draft-and-production-deploys) - each new draft has a unique URL (based on the Staging URL) that will persist even when later revisions are deployed.

## Redirects

The app is concerned with two different types of redirects that can be defined in frontmatter.

### Internal Redirects (within Docs 2.0)

_For specific examples of when to use redirects, see: [How to avoid breaking links when reorganizing, consolidating or deprecating content](docs/how-tos/avoid-breaking-links.md)._

#### `redirects`

The `redirects` frontmatter is to be used for redirects internal to Docs. For example, if you had a file `great_file.mdx` with this following frontmatter...

```yaml
redirects:
  - "/old_path"
  - "/another_old_path"
```

both `/old_path` and `/another_old_path` would redirect to `great_file.mdx`'s current path. This is perfect for setting up redirects when moving a file around within Docs. Redirects created with `redirects` are permanent (301).

These paths can be absolute (starting with the root of the site) or relative (to the file in which they are contained). For a `/file/at/path/`,

- Absolute: `/path/to/file/` - redirects requests for /path/to/file to /file/at/path/
- Relative: `former_child/` - redirects requests for /file/at/path/former_child/ to /file/at/path/
- Relative: `../sibling/` - redirects requests for /file/at/sibling/ to /file/at/path/

#### Netlify-specific redirects

Netlify is the hosting service we use for Docs. Netlify-specific redirects can be found in [`/static/_redirects`](static/_redirects). These are generally used for large-scale redirects, such as when renaming or removing an entire product version.

### Docs 1.0 to Docs 2.0 redirects

This app builds a list of server-side redirects that reference the Docs 1.0 path (`/edb-docs/`). These redirects direct users from links to the old docs site, to the appropriate page on the new docs site.

#### `legacyRedirectsGenerated`

This frontmatter is an automatically generated list of redirects for Docs 1.0 to Docs 2.0 (this repo). These redirects are built by `scripts/legacy_redirects/add_legecy_redirects.py`, and **should not be manually edited**.

#### `legacyRedirects`

If you need to setup a redirect from Docs 1.0 to Docs 2.0 manually, this is the place to do it. If the `legacyRedirectsGenerated` frontmatter does not include the redirect you need, you should add it here.

# MDX Format

Documentation must be formatted as an [MDX file](https://www.gatsbyjs.com/docs/how-to/routing/mdx/) with the `.mdx` extension. MDX is a superset of [Markdown](https://www.markdownguide.org/). See [What is MDX?](https://mdxjs.com/docs/what-is-mdx/) for a detailed explanation of the format.

## Frontmatter

Each document requires a [YAML](https://yaml.org) frontmatter section at the top with a title:

```
---
title: Title of page
---
```

If the title contains [special characters](https://stackoverflow.com/questions/19109912/yaml-do-i-need-quotes-for-strings-in-yaml), it will need to be quoted. There also needs to be a space after `title:`

In addition to `title`, frontmatter may optionally include `navTitle` and `description`:

```
---
title: An exhaustive guide to all things wonderful about Postgres
navTitle: Postgres guide
description: Everything you need to know about Postgres
---
```

The `navTitle` is used for the left navigation so it can take up less space. It is also used in "cards".

The `description` is used in cards as well.

## Markdown styling

All of these files use Markdown for styling. The options for what can be done can be seen [here](https://github.com/EnterpriseDB/docs/blob/master/advocacy_docs/playground/1/01_examples/index.mdx)

## Admonitions (Notes, Warnings, etc.)

If you need to draw attention to information, consider using an admonition:

```
!!! Note Optional title
    This is text you'd like the reader to notice.
```

Admonitions begin with the `!!!` signifier. Next comes a (case-insensitive) type which is one of:

- important
- tip
- note
- caution
- warning

There are several [aliases](https://github.com/elviswolcott/remark-admonitions#usage):

- info => important
- success => tip
- secondary => note
- danger => warning
- seealso => note
- hint => tip

Titles are optional. If you don't include one, the admonition will default to the type name ("Important", "Tip", etc.).

The body of the admonition is indented 4 spaces. It should line up with the first letter of the admonition type. Alternatively, fenced admonitions that begin and end with `!!!` lines are supported:

```
!!! Tip
Use fenced admonitions to avoid space counting.
!!!
```

For examples of what you can do with admonitions, see [this demo](https://github.com/EnterpriseDB/docs/blob/main/advocacy_docs/playground/1/01_examples/admonitions.mdx).

## Ordering of files

The items in the left nav are sorted alphabetically by file name. This can be done with a numerical prefix. The titles of each page are used for the names in the left nav.

## Search

Content is indexed for search when the production site builds.

## Using Vale

[Vale](https://vale.sh) is a prose linter that checks documentation against EDB style rules. The configuration and custom rules live in the `vale/` directory.

### Quickstart 

1. Install Vale on your Mac

Install Vale with Homebrew:
  
    ```shell
    brew install vale
    ```

1. Install the Vale extension in VS Code
    1. Open VS Code and go to the Extensions view (**⌘⇧X**).
    2. Search for **Vale VSCode**.
    3. Select the extension by **Chris Chinchilla** and click **Install**.


**No additional VS Code configuration is needed.** The extension calls the Vale CLI in the background, and Vale automatically finds your config at `docs-editorial/vale/.vale.ini`.

The [Vale VS Code extension](https://marketplace.visualstudio.com/items?itemName=ChrisChinchilla.vale-vscode) runs Vale in the background as you write and highlights rule violations inline, similar to a spell checker.     
Flagged text is underlined with a squiggly line: red for errors, yellow for warnings, and blue for suggestions. Hovering over an underlined word or phrase shows the rule name and the suggested fix. 

All issues also appear collected in the **Problems** panel (**View > Problems**, or **⌘⇧M**).

If the extension isn't picking up the rules, try restarting VS Code. 

While the extension is useful for catching issues as you write, [running Vale from the terminal](#running-vale-from-the-terminal) gives you a complete, definitive list of all flagged items across a file or directory — useful before committing or submitting a PR. See [Basic usage](#basic-usage) above.

### Viewing and configuring Vale styles

The subdirectories `EDB` and `Custom` under `vale/styles` contain the rules Vale enforces. 

Feel free to edit the rules if you come up with changes that will help the team, and commit them as part of your current PR.

**EDB rules** (`vale/styles/EDB/`):

EDB-specific style guide rules (contractions, tone, verbiage, headings, etc.). See the [EDB documentation style guide](https://www.enterprisedb.com/docs/community/contributing/styleguide/) for the rationale behind each rule.

| Rule | What it checks |
|------|---------------|
| `Acronyms` | Acronyms defined on first use. Contains an exception list of common acronyms that don't need defining (e.g. API, SQL, URL) — edit `Acronyms.yml` to add more. |
| `ActiveVoice` | Passive voice constructions |
| `Contractions` | Enforces contractions (e.g. "do not" → "don't") |
| `DontUse` | Avoid these words |
| `HeadingPunctuation` | End punctuation in headings |
| `Headings` | Title case in bold text (should be sentence case). Contains an exception list of proper nouns and product names that are always allowed in uppercase — edit `Headings.yml` to add more. |
| `NoMetaDiscourse` | "Documenting the documentation": "in this section", "this guide explains", etc. |
| `OxfordComma` | Missing Oxford comma |
| `Semicolon` | Semicolons — use two sentences instead |
| `SentenceLength` | Sentences over 26 words |
| `Spacing` | Double spaces and missing spaces after sentence-ending punctuation |
| `Tone` | Filler/hyperbole: "obviously", "simply", "easy to", "basically", "just" |
| `VagueThis` | Vague use of "this" without a following noun |
| `Verbiage` | Verbose phrases and Latin abbreviations: `e.g.` → "for example", `in order to` → "to", etc. |

**Custom rules** (`vale/styles/Custom/`):

Other rules covering formatting, frontmatter validation, git conflict detection, and page length.

| Rule | What it checks |
|------|---------------|
| `FrontmatterDescription` | Frontmatter `description` field ends with a period or colon |
| `FrontmatterDescriptionNotEmpty` | Frontmatter `description` field is present and not empty |
| `gitconflicts` | Unresolved git conflict markers |
| `PageLength` | Page exceeds 100,000 characters — consider splitting |


### Running Vale from the terminal

Run Vale against a file or a directory:

```shell
vale product_docs/docs/pgaa/1.6/release_notes.mdx
vale product_docs/docs/pgaa/
```

Run Vale against the files you are currently modifying in your branch:

```shell
git status --porcelain | awk '$1 ~ /[MA]/ {print $2}' | xargs vale
```

Run Vale so it only displays error-level messages:

```shell
vale --minAlertLevel=error [path/to/your/files]
```

Run Vale with `--output=line` to easily identify the line where an issue is:

```shell
vale --output=line product_docs/docs/pgaa/
```

If one of the rules is getting too noisy, you can silence it in your local `~/Library/Application Support/vale/.vale.ini`. For example, to silence the active voice rule:

```
EDB.ActiveVoice = NO
```


## Contributions

[We love feedback!](https://www.enterprisedb.com/docs/community/contributing/)

To contribute content to this site submit as a pull request (PR). There are two options for this:

Option 1: Making changes locally

1. [Clone](https://docs.github.com/en/github/creating-cloning-and-archiving-repositories/cloning-a-repository) this repository.
2. [Make a new branch.](https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging)
3. Add commits to branch and [push to GitHub](https://git-scm.com/book/en/v2/Git-Branching-Remote-Branches).
4. Create a new PR on GitHub.

Option 2: Editing files on GitHub

1. Edit a file on GitHub.
2. Submit changes as a PR on a new branch.

### Style Guide for EDB contributors

See [EDB documentation style guide](https://www.enterprisedb.com/docs/community/contributing/styleguide/).
