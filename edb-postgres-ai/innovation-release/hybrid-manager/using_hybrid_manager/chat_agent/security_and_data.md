---
title: Chat Agent security and data handling
description: How the Hybrid Manager Chat Agent authorizes actions, scopes data to projects, handles secrets, audits activity, and stores conversations.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/chat_agent/security_and_data/
lastModified: 2026-12-18T15:37:45-05:00
---

# Chat Agent security and data handling

The Hybrid Manager (HM) Chat Agent is a convenience layer over the same APIs that power the HM console. It doesn't introduce a new privilege model and doesn't act on its own authority.

## Authorization model

Chat Agent isn't a privileged service account. Your HM identity and project context travel with every request it makes. Chat Agent runs as the authenticated user, against the same APIs you can already call. It can't see resources you can't see, or perform actions you don't have permission to perform. Requests without a verified user identity are rejected.

When your organization removes a permission, revokes a project membership, or disables a user, those changes apply to Chat Agent immediately. No Chat Agent-specific configuration is needed.

## Secret handling

When Chat Agent needs a secret as input, it collects the value through a structured form with a hidden input. An example is a database password during Postgres Cluster lifecycle management. The form-collected value stays inside HM. HM never sends it to the LLM or includes it in the conversation transcript.

This guarantee applies only when the configured model is Large or Extra Large tier. Those tiers ask structured follow-up questions for inputs like passwords. At lower tiers, Chat Agent uses free-form prompts. Any secret you type into chat then passes through the model with the rest of your prompt. See [Skills available at each tier](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/chat_agent/configure/#skills-available-at-each-tier).

## Audit logging

Every action Chat Agent performs is recorded in the HM activity log, alongside HM console and API activity. See [Activity Log](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hm_overview/using-portal/#portal-related-options).

## Conversation storage and isolation

Conversations are stored inside your HM organization so you can resume them later. Each conversation is private to its creator. No one else, including organization owners and project administrators, can list, load, or download its messages through Chat Agent or its API. The HM activity log records actions, not the prompts or responses.

You can delete a conversation from Chat Agent's conversations sidebar and rename the auto-generated subject. You can't recover a conversation after you've deleted it.

Ad-hoc SQL queries you run from a cluster detail page aren't stored — refreshing or closing the page clears them.

## User preference storage

Chat Agent can store standing reply preferences: language, tone, structure, length, and technical depth. It follows your choices in every conversation. These values are stored per-user inside your HM organization's database, separate from conversation history.

Preference memory is off by default. Chat Agent asks you to confirm before enabling it, and you can disable or clear your preferences at any time. Disabling stops Chat Agent from applying your preferences but keeps the saved values so you can re-enable later. Clearing permanently removes individual values or all of them. Both actions require your confirmation before they execute.

No preference data is shared with other users. Organization owners and administrators can't view your saved preferences through Chat Agent or its API.

For the full list of available preferences and how to manage them, see [User communication preferences](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/chat_agent/user_preferences/).

## Prompts and the model provider

Your prompts and Chat Agent's responses pass through the LLM your administrator configured. With a self-hosted model, both stay inside your infrastructure. With a third-party model, they leave your infrastructure to reach the vendor — choose providers whose data-handling and retention policies match your organization's requirements.

Treat the model as part of your data path. Sensitive values collected through structured forms stay inside HM — see [Secret handling](#secret-handling). Anything else you type into chat reaches the model.

## Knowledge cutoff

Chat Agent answers HM questions from a versioned documentation snapshot shipped with each release. For how the snapshot works, citation behavior, and knowledge cutoff handling, see [HM documentation Q\&A](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/chat_agent/capabilities/#hm-documentation-qa).

## See also

- [What the Chat Agent can do](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/chat_agent/capabilities/) — full capability catalog with scope boundaries.
- [Configure the Chat Agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/chat_agent/configure/) — model configuration, including self-hosted versus third-party provider considerations.
- [Troubleshooting](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/chat_agent/troubleshooting/) — common issues and how to resolve them.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
