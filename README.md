# Khedma

A website where E-JUST students explain lectures to each other.
Project of the course **Network and Web Programming (CNC111)**, E-JUST.

**Team:** Omar Khaled, Malek Amr, Omar Ghallap

**Live site:** https://malek-amr2.free.nf

## What is in this repository

| Folder or file | What it is |
|---|---|
| [`khedma-php/`](khedma-php) | **The final project (Phase 3):** XHTML + CSS + JavaScript + PHP + MySQL |
| [`documents/`](documents) | The cover sheet, the QR code and the diagrams as images |
| `Khedma_Documentation.pdf` (and `.docx`) | **The documentation:** stakeholders, requirements, UML diagrams, narrative use cases, and every evaluation item |
| `Khedma_Phase1_Documentation.pdf` | Phase 1: idea, stakeholders, market analysis, site map |
| `server.js`, `routes/`, `public/`, `database/` | Phase 2: the first version with Node.js + Express + SQLite |
| `khedma-simple/` | Phase 2: a simpler Node.js version that saves the data in a JSON file |
| `setup-xampp.sh` | Linux script: installs XAMPP and puts `khedma-php` in it |
| `upload-to-live.py` | Uploads `khedma-php` to the live site with FTP (asks for the hosting password) |

## How to run the final project

1. Install [XAMPP](https://www.apachefriends.org) and copy the folder `khedma-php` into its `htdocs` folder.
2. Start **Apache** and **MySQL**.
3. Open http://localhost/phpmyadmin, click **Import**, and choose `khedma-php/database/khedma.sql`.
4. Open http://localhost/khedma-php/

| Test account | Password |
|---|---|
| admin@ejust.edu.eg | admin123 |
| ahmed@ejust.edu.eg, mariam@ejust.edu.eg, omar@ejust.edu.eg, nour@ejust.edu.eg | student123 |

These accounts are sample data for testing only.

More details: [`khedma-php/README.md`](khedma-php/README.md) and
[`Khedma_Documentation.pdf`](Khedma_Documentation.pdf).
