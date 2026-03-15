__LINKSCOUT__

LinkedIn Network CRM ΓÇö Chrome Extension

__Product Requirements Document__

Version 1\.0  |  Personal Tool  |  MV3 Chrome Extension

Author: Abdulawwal Intisor \(Intitech\)  |  March 2026

FUTA Software Engineering  ┬╖  Akure, Nigeria

# __1\. Product Overview__

LinkScout is a personal Chrome \(MV3\) browser extension that captures LinkedIn profile data with a single click while browsing, and organises saved contacts in a persistent local dashboard\. It eliminates manual copy\-paste when tracking companies for internship opportunities, freelance clients, and long\-term networking goals\.

≡ƒôî  Problem: 1,000\+ LinkedIn connections, 100\+ companies tracked manually ΓÇö no single source of truth\.

Γ£à  Solution: One\-click profile capture ΓåÆ local CRM ΓåÆ tag, filter, note, act\.

≡ƒÄ»  Primary User: Abdulawwal Intisor \(Intitech\) ΓÇö SE student, FUTA, Nigeria\.

≡ƒöÆ  Data stays 100% local ΓÇö Chrome storage\.local, never leaves the device\.

## __1\.1  Goals__

- Capture LinkedIn profile data \(name, role, company, about\) in under 3 seconds
- Tag contacts across four intent categories: Internship, Freelance, Network, Watch
- Track company pipeline from Scouting ΓåÆ Connected ΓåÆ Talking ΓåÆ Applied ΓåÆ Done
- Search and filter 1,000\+ contacts without lag
- Require zero backend, zero auth, zero ongoing cost

## __1\.2  Non\-Goals \(V1\)__

- No auto\-bulk scraping ΓÇö one profile at a time, manual trigger only
- No cloud sync ΓÇö local storage only in V1
- No LinkedIn API integration ΓÇö DOM extraction only
- No email outreach automation
- No mobile support

# __2\. User Stories__

__ID__

__As a user, I want toΓÇª__

__So thatΓÇª__

US\-01

Click a button on any LinkedIn profile and auto\-capture name, role, company, and about snippet

I don't have to type anything manually

US\-02

Tag a contact as Internship / Freelance / Network / Watch in one click

I know why I saved each person

US\-03

Add a quick note to any contact right after saving

I can record context before I forget

US\-04

See all saved contacts in a side panel without leaving LinkedIn

I can review my list while browsing

US\-05

Search contacts by name, company, or role instantly

I can find anyone in my 1,000\+ list fast

US\-06

Update the stage of a company \(Scout ΓåÆ Connected ΓåÆ Talking\)

I can track my outreach progress

US\-07

See when I last visited or interacted with a contact

I know who I've been neglecting

US\-08

Export my contact list as JSON or CSV

I can back up or analyse my data externally

US\-09

Delete a contact or company from my list

I can keep my CRM clean

US\-10

Open a contact's LinkedIn profile directly from the dashboard

I don't have to search for them again

# __3\. Functional Requirements__

## __3\.1  Profile Capture \(Content Script\)__

__Req ID__

__Requirement__

__Priority__

FR\-01

Detect when user is on a linkedin\.com/in/\* page

P0

FR\-02

Extract: Full Name, Headline, Current Company, Location, About snippet \(first 300 chars\), Profile URL

P0

FR\-03

Trigger extraction ONLY on manual icon click ΓÇö no background auto\-scraping

P0

FR\-04

Show extracted data preview in side panel before saving

P1

FR\-05

Handle missing fields gracefully \(show "ΓÇö" if field not found\)

P1

FR\-06

Detect if profile already saved and show update prompt instead

P1

FR\-07

Extract most recent job title and company from experience section

P2

## __3\.2  Tagging & Notes__

__Req ID__

__Requirement__

__Priority__

FR\-08

Four fixed tags: INTERNSHIP, FREELANCE, NETWORK, WATCH

P0

FR\-09

One contact can have multiple tags

P1

FR\-10

Free\-text note field \(max 500 chars\) per contact

P0

FR\-11

Notes editable after initial save

P1

## __3\.3  Company Pipeline__

__Req ID__

__Requirement__

__Priority__

FR\-12

Auto\-group contacts by company

P1

FR\-13

Company stage: Scouting ΓåÆ Connected ΓåÆ Talking ΓåÆ Applied ΓåÆ Done

P0

FR\-14

Stage change updates timestamp automatically

P1

FR\-15

Company card shows count of contacts saved from that company

P2

## __3\.4  Dashboard__

__Req ID__

__Requirement__

__Priority__

FR\-16

Side panel renders all saved contacts

P0

FR\-17

Search by name, company, role in real time

P0

FR\-18

Filter by tag \(Internship / Freelance / Network / Watch\)

P0

FR\-19

Sort by: date saved, last visited, name A\-Z

P1

FR\-20

Click contact ΓåÆ opens LinkedIn profile in new tab

P1

FR\-21

Stats bar: total contacts, contacts per tag

P2

FR\-22

Export all data as JSON file \(single click\)

P2

# __4\. Technical Architecture__

## __4\.1  Extension File Structure__

__FILE STRUCTURE__

linkscout/

Γö£ΓöÇΓöÇ manifest\.json          MV3 manifest

Γö£ΓöÇΓöÇ content/

Γöé   Γö£ΓöÇΓöÇ content\.js         Injected into linkedin\.com/in/\* pages

Γöé   ΓööΓöÇΓöÇ selectors\.js       ALL DOM selectors in one file \(easy maintenance\)

Γö£ΓöÇΓöÇ sidepanel/

Γöé   Γö£ΓöÇΓöÇ sidepanel\.html     Main UI ΓÇö contact list \+ capture preview

Γöé   Γö£ΓöÇΓöÇ sidepanel\.js       UI logic, event handlers

Γöé   ΓööΓöÇΓöÇ sidepanel\.css      Styles

Γö£ΓöÇΓöÇ background/

Γöé   ΓööΓöÇΓöÇ service\-worker\.js  MV3 background ΓÇö message routing only

Γö£ΓöÇΓöÇ storage/

Γöé   ΓööΓöÇΓöÇ storage\.js         chrome\.storage\.local wrapper \+ schema

ΓööΓöÇΓöÇ assets/

    ΓööΓöÇΓöÇ icons/             16, 32, 48, 128px icons

## __4\.2  Data Flow__

__DATA FLOW__

  USER visits linkedin\.com/in/someone

          Γöé

          Γû╝

  content\.js loads \(matches URL pattern\)

          Γöé

  USER clicks extension icon

          Γöé

          Γû╝

  selectors\.js ΓåÆ querySelectorAll ΓåÆ extract fields

          Γöé

          Γû╝

  chrome\.runtime\.sendMessage\(\{ type: "PROFILE\_DATA", payload \}\)

          Γöé

          Γû╝

  service\-worker\.js ΓåÆ forwards to side panel

          Γöé

          Γû╝

  sidepanel\.js ΓåÆ renders preview ΓåÆ user adds tag \+ note

          Γöé

  USER clicks SAVE

          Γöé

          Γû╝

  storage\.js ΓåÆ chrome\.storage\.local\.set\(contact\)

          Γöé

          Γû╝

  Dashboard updates in real time

## __4\.3  Data Schema__

__CONTACT SCHEMA__

Contact \{

  id:           string,     // timestamp \+ random suffix

  name:         string,     // Full name

  headline:     string,     // Job title / headline

  company:      string,     // Current company

  location:     string,     // City, Country

  about:        string,     // First 300 chars of About section

  profile\_url:  string,     // linkedin\.com/in/username

  tags:         string\[\],   // \["internship","freelance","network","watch"\]

  note:         string,     // Free text, max 500 chars

  company\_stage:string,     // scout|connected|talking|applied|done

  saved\_at:     ISO string, // First save timestamp

  last\_visited: ISO string, // Last time profile was opened via extension

  updated\_at:   ISO string, // Last edit timestamp

\}

## __4\.4  DOM Selectors \(selectors\.js\)__

All selectors are maintained in a single dedicated file\. When LinkedIn updates their DOM, only this file needs to change ΓÇö no other logic is touched\.

__SELECTORS\.JS__

const SELECTORS = \{

  name:     "h1",                              // Profile name ΓÇö always h1

  headline: "\.text\-body\-medium",               // Headline below name

  location: "\.text\-body\-small\.inline",         // Location text

  about:    "\#about ~ \.display\-flex span",     // About section content

  company:  "\.experience\-item:first\-child \.company\-name",

  // Fallback selectors \(LinkedIn changes these most often\):

  headline\_fb: "\[data\-generated\-suggestion\-target\]",

  company\_fb:  "\.pv\-text\-details\_\_right\-panel",

\};

// NOTE: Verify selectors against live LinkedIn DOM before each release\.

// LinkedIn rotates class names periodically ΓÇö this file is the only

// maintenance point for the entire extension\.

# __5\. System Diagrams__

## __5\.1  Component Diagram__

__COMPONENT DIAGRAM__

ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ

Γöé                   CHROME BROWSER                        Γöé

Γöé                                                         Γöé

Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ    ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ  Γöé

Γöé  Γöé  LINKEDIN TAB    Γöé    Γöé    LINKSCOUT EXTENSION   Γöé  Γöé

Γöé  Γöé                  Γöé    Γöé                          Γöé  Γöé

Γöé  Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ  Γöé    Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ  Γöé  Γöé

Γöé  Γöé  Γöécontent\.js  ΓöéΓùäΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓû║Γöé service\-worker\.js  Γöé  Γöé  Γöé

Γöé  Γöé  Γöéselectors\.jsΓöé  Γöé    Γöé  Γöé  \(message router\)  Γöé  Γöé  Γöé

Γöé  Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ  Γöé    Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ  Γöé  Γöé

Γöé  Γöé                  Γöé    Γöé           Γöé               Γöé  Γöé

Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ    Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ  Γöé  Γöé

Γöé                          Γöé  Γöé   sidepanel\.html   Γöé  Γöé  Γöé

Γöé                          Γöé  Γöé   sidepanel\.js     Γöé  Γöé  Γöé

Γöé                          Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ  Γöé  Γöé

Γöé                          Γöé           Γöé               Γöé  Γöé

Γöé                          Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ  Γöé  Γöé

Γöé                          Γöé  Γöé   storage\.js       Γöé  Γöé  Γöé

Γöé                          Γöé  Γöé chrome\.storage     Γöé  Γöé  Γöé

Γöé                          Γöé  Γöé   \.local           Γöé  Γöé  Γöé

Γöé                          Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ  Γöé  Γöé

Γöé                          ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ  Γöé

ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ

## __5\.2  User Flow Diagram__

__USER FLOW__

  START: User browses LinkedIn

         Γöé

         Γû╝

  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ       NO

  Γöé On /in/\* profile?Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû║ Continue browsing

  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ

         Γöé YES

         Γû╝

  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ

  Γöé Click extension  Γöé

  Γöé icon             Γöé

  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ

         Γöé

         Γû╝

  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ       YES

  Γöé Already saved?   Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû║ Show UPDATE prompt

  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ                      Γöé

         Γöé NO                               Γöé

         Γû╝                                  Γû╝

  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ            ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ

  Γöé Extract \+ show   Γöé            Γöé Edit tag / note  Γöé

  Γöé preview panel    Γöé            Γöé ΓåÆ Update saved   Γöé

  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ            ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ

         Γöé

         Γû╝

  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ

  Γöé Select tag\(s\)    Γöé

  Γöé Add note         Γöé

  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ

         Γöé

         Γû╝

  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ

  Γöé Click SAVE       Γöé

  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ

         Γöé

         Γû╝

  Contact saved to chrome\.storage\.local

  Dashboard updates instantly

         Γöé

         Γû╝

  END: Continue browsing

## __5\.3  State Machine ΓÇö Company Stage__

__COMPANY STAGE STATE MACHINE__

  ΓùÅ  START

     Γöé

     Γû╝

  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   connect    ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   respond   ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ

  ΓöéSCOUTING ΓöéΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû║Γöé CONNECTED ΓöéΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû║Γöé TALKING Γöé

  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ              ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ             ΓööΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÿ

       Γû▓                                                   Γöé

       Γöé restart                                  apply    Γöé

       Γöé                                                   Γû╝

  ΓöîΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÉ   offer                          ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ

  Γöé  WATCH  ΓöéΓùäΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöé    APPLIED    Γöé

  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ                                  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ

                                                        Γöé accepted

                                                        Γû╝

                                               ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ

                                               Γöé      DONE      Γöé

                                               ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ

# __6\. Non\-Functional Requirements__

__Requirement__

__Target__

Search response time

< 100ms for 1,000\+ contacts

Profile extraction time

< 500ms after click

Storage footprint

< 5MB for 1,000 contacts \(chrome\.storage\.local limit: 10MB\)

LinkedIn ToS risk

Minimal ΓÇö manual trigger, local storage, no bulk actions

Browser support

Chrome 88\+ / Brave \(MV3\)\. Firefox planned for V2

Offline capability

100% ΓÇö no network calls required

Selector maintenance

selectors\.js updates only ΓÇö zero logic changes needed

Extension load time

< 50ms ΓÇö no heavy dependencies

# __7\. Risk Register__

__Risk__

__Likelihood__

__Mitigation__

LinkedIn DOM changes break selectors

High ΓÇö LinkedIn updates regularly

All selectors in selectors\.js ΓÇö fix in one file without touching logic

LinkedIn ToS ΓÇö account restriction

Low at personal, manual, local scale

Manual trigger only\. Never auto\-scrape\. Data never leaves device\.

chrome\.storage\.local 10MB limit hit

Low for 1,000 contacts \(~5MB est\.\)

Export \+ clear old contacts\. Add storage usage indicator in V2\.

Side panel not available on older Chrome

Low ΓÇö Chrome 114\+ required for side panel API

Fallback to popup UI if side panel unavailable

Data loss \(browser reset / uninstall\)

Medium

Export to JSON as regular habit\. V2: optional cloud backup\.

# __8\. Build Milestones__

__Milestone__

__Deliverable__

__Status__

M1 ΓÇö Setup

manifest\.json, file structure, selectors\.js with verified DOM selectors

Planned

M2 ΓÇö Capture

content\.js extracts all fields correctly on live LinkedIn profiles

Planned

M3 ΓÇö Storage

storage\.js CRUD working, schema validated, no data loss

Planned

M4 ΓÇö Side Panel

sidepanel UI renders, capture preview works, save to storage works

Planned

M5 ΓÇö Dashboard

Search, filter by tag, sort, open profile link all working

Planned

M6 ΓÇö Polish

Duplicate detection, update prompt, export JSON, stats bar

Planned

M7 ΓÇö Seed Import

Bulk import existing 100\+ companies from network tracker HTML app

Planned

## __Estimated Build Time__

2ΓÇô3 days of focused work post\-lockin\. M1ΓÇôM3 is the hardest part \(DOM selector verification requires live LinkedIn access\)\. M4ΓÇôM6 is standard web development\.

ΓÜí  Key insight: Study Yale3 on GitHub \(github\.com/KartikayKaul/Yale3\) before writing any code\.

    It is a working Chrome extension doing exactly this\. Use it as reference architecture,

    especially the selectors pattern and MV3 message passing structure\.

# __9\. V2 ΓÇö Notion Sync Specification__

V2 introduces optional Notion database sync, solving the core V1 limitation: contacts saved on desktop are inaccessible on mobile\. When enabled, every contact saved or updated in LinkScout is mirrored to a user\-configured Notion database in real time\.

≡ƒÄ»  V2 Goal: Save a contact on PC ΓåÆ open Notion app on phone ΓåÆ contact is there\.

≡ƒöæ  Auth model: User pastes their Notion Integration Token into extension settings\.

≡ƒôª  Data flows ONE WAY in V2: Extension ΓåÆ Notion \(read\-back planned for V3\)\.

≡ƒÆ░  Cost: Free ΓÇö Notion API is free, no backend required, direct API calls from extension\.

## __9\.1  How Notion Integration Works__

Notion exposes a REST API that allows creating and updating database entries programmatically\. LinkScout calls this API directly from the extension service worker ΓÇö no backend server required\.

One\-time setup flow:

1. User creates a Notion Integration at notion\.so/my\-integrations and copies the API token
2. User creates a Notion database using the LinkScout template provided
3. User shares the database with their integration in Notion
4. User pastes the API token \+ database ID into LinkScout Settings
5. Sync is now live ΓÇö all future saves push to Notion automatically

## __9\.2  Notion Database Schema__

Each contact becomes one Notion page \(row\) with the following properties:

__Notion Property__

__Type__

__Maps From__

Name

Title

contact\.name

Headline

Rich Text

contact\.headline

Company

Select

contact\.company

Location

Rich Text

contact\.location

About

Rich Text

contact\.about

LinkedIn URL

URL

contact\.profile\_url

Tags

Multi\-select

contact\.tags\[\]

Company Stage

Select

contact\.company\_stage

Note

Rich Text

contact\.note

Saved At

Date

contact\.saved\_at

Last Visited

Date

contact\.last\_visited

LinkScout ID

Rich Text

contact\.id \(used for dedup\)

## __9\.3  Sync Architecture__

__NOTION SYNC DATA FLOW__

  USER saves contact in LinkScout

          |

          v

  storage\.js \-> save to chrome\.storage\.local \(always first\)

          |

          v

  \+\-\-\-\-\-\-\-\-\-\-\-\-\-\-\-\-\-\-\-\-\-\-\-\-\+

  | Notion sync enabled?  |\-\-\-\- NO \-\-\-> Done \(V1 behaviour\)

  \+\-\-\-\-\-\-\-\-\-\-\-\+\-\-\-\-\-\-\-\-\-\-\-\+

              | YES

              v

  notion\-sync\.js \-> query Notion: does page exist?

  \(filter by LinkScout ID property\)

              |

      \+\-\-\-\-\-\-\-\+\-\-\-\-\-\-\-\-\+

      | NO             | YES

      v                v

  POST /v1/pages   PATCH /v1/pages/\{page\_id\}

  \(create new\)     \(update existing\)

      |                |

      \+\-\-\-\-\-\-\-\+\-\-\-\-\-\-\-\-\+

              v

  Store Notion page\_id in chrome\.storage\.local

  \(prevents duplicate pages on future updates\)

              |

              v

  Contact now accessible in Notion mobile app

## __9\.4  V2 File Structure__

__V2 FILE STRUCTURE__

linkscout/

|\-\- manifest\.json

|\-\- content/

|   |\-\- content\.js

|   \+\-\- selectors\.js

|\-\- sidepanel/

|   |\-\- sidepanel\.html

|   |\-\- sidepanel\.js

|   \+\-\- sidepanel\.css

|\-\- background/

|   \+\-\- service\-worker\.js

|\-\- storage/

|   \+\-\- storage\.js

|\-\- sync/                        <\-\- NEW in V2

|   \+\-\- notion\-sync\.js               Notion API calls

|\-\- settings/                    <\-\- NEW in V2

|   |\-\- settings\.html                Token \+ DB ID input UI

|   \+\-\- settings\.js

\+\-\- assets/

    \+\-\- icons/

## __9\.5  Notion API Reference__

__notion\-sync\.js API CALLS__

// API BASE \+ VERSION

const BASE = "https://api\.notion\.com/v1";

const NOTION\_VERSION = "2022\-06\-28";  // always pin this

// Required headers for every request

headers: \{

  "Authorization": \`Bearer $\{token\}\`,

  "Content\-Type": "application/json",

  "Notion\-Version": NOTION\_VERSION,

\}

// 1\. CREATE a new contact page

POST $\{BASE\}/pages

body: \{ parent: \{ database\_id: DB\_ID \}, properties: \{ \.\.\.contact \} \}

// 2\. UPDATE existing contact page

PATCH $\{BASE\}/pages/$\{notion\_page\_id\}

body: \{ properties: \{ \.\.\.updated fields \} \}

// 3\. QUERY ΓÇö check if contact already exists

POST $\{BASE\}/databases/$\{DB\_ID\}/query

body: \{

  filter: \{

    property: "LinkScout ID",

    rich\_text: \{ equals: contact\.id \}

  \}

\}

// Rate limit: 3 requests/second

// Bulk sync: add 400ms delay between each request

## __9\.6  Settings UI__

__Field__

__Description__

__Validation__

Notion API Token

From notion\.so/my\-integrations

Must start with "secret\_"

Database ID

32\-char ID from Notion DB URL

Must be 32 chars, hex

Sync Mode

Auto \(on save\) / Manual only

Toggle switch

Test Connection

Calls Notion API to verify access

Shows green/red result

≡ƒöÉ  Security: The Notion token is stored in chrome\.storage\.local \(Chrome\-managed\)\.

    It never leaves your device except in direct HTTPS calls to api\.notion\.com\.

    Acceptable for personal use\. Do NOT publish this extension publicly with sync

    enabled ΓÇö this architecture is personal\-tool\-only\.

## __9\.7  V2 Functional Requirements__

__Req ID__

__Requirement__

__Priority__

V2\-FR\-01

Settings page ΓÇö input and save Notion token \+ database ID

P0

V2\-FR\-02

Test Connection button validates token before saving

P0

V2\-FR\-03

On contact save, auto\-push to Notion if sync enabled

P0

V2\-FR\-04

On contact update, PATCH existing Notion page

P0

V2\-FR\-05

Store Notion page\_id per contact to prevent duplicates

P0

V2\-FR\-06

Sync status per contact: synced / pending / failed

P1

V2\-FR\-07

Auto\-retry failed syncs on next extension open

P1

V2\-FR\-08

Bulk sync ΓÇö push all existing V1 contacts to Notion on setup

P1

V2\-FR\-09

Sync toggle ΓÇö disable without losing saved token

P2

V2\-FR\-10

On delete in extension, archive \(not delete\) the Notion page

P2

## __9\.8  V2 Risk Register__

__Risk__

__Likelihood__

__Mitigation__

Notion API rate limit \(3 req/sec\) hit during bulk sync

Medium

Queue requests with 400ms delay between each

User loses API token access

Low

Settings always editable ΓÇö re\-enter to restore

Notion changes API schema

Very low ΓÇö stable since 2021

Pin Notion\-Version header to 2022\-06\-28

Token exposed if device compromised

Low

Personal use only ΓÇö document this clearly

Notion free plan limits

None for this use case

API is fully free with no page/row limits

## __9\.9  V2 Build Milestones__

__Milestone__

__Deliverable__

__Depends On__

V2\-M1

notion\-sync\.js ΓÇö create and update functions working

V1 complete

V2\-M2

Settings UI ΓÇö token input, test connection

V2\-M1

V2\-M3

Auto\-sync on save ΓÇö every new contact pushed

V2\-M2

V2\-M4

Update sync ΓÇö changes propagate to Notion

V2\-M3

V2\-M5

Bulk sync ΓÇö push all existing contacts on first setup

V2\-M4

V2\-M6

Sync status indicators \+ retry logic

V2\-M5

# __10\. Other V2 Features__

- Firefox support ΓÇö MV3 compatible manifest adjustments
- Company page capture ΓÇö detect linkedin\.com/company/\* pages
- Reminder system ΓÇö flag contacts not touched in 30\+ days
- Timestamped notes history per contact
- LinkedIn post activity capture ΓÇö save recent post snippet
- CSV/Excel export in addition to JSON
- Integration with companion Network Tracker dashboard app

# __11\. References__

__Resource__

__Link / Note__

Yale3 ΓÇö Reference Chrome Extension

github\.com/KartikayKaul/Yale3

Chrome MV3 Documentation

developer\.chrome\.com/docs/extensions/mv3

Chrome Side Panel API

developer\.chrome\.com/docs/extensions/reference/sidePanel

chrome\.storage\.local limits

10MB per extension ΓÇö ~10,000 contacts

LinkedIn ToS ΓÇö Data Scraping Policy

linkedin\.com/legal/user\-agreement Section 8\.2

Notion API Reference

developers\.notion\.com/reference/intro

Notion Integration Setup Guide

notion\.so/my\-integrations

Notion API Version to pin

2022\-06\-28

Notion Rate Limits

3 requests/second per integration token

Network Tracker App \(companion\)

Built in session ΓÇö HTML/JS local CRM

*ΓÇö End of Document ΓÇö*

