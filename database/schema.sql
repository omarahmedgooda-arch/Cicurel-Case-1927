-- =============================================================
-- Cicurel Case 1927 - database structure
-- Run this file first, then seed.sql
-- utf8mb4 is required so Arabic text is stored correctly
-- =============================================================

DROP DATABASE IF EXISTS cicurel_case;
CREATE DATABASE cicurel_case CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cicurel_case;

-- -------------------------------------------------------------
-- clues: the evidence in the player's notebook
-- source = 'villa'      -> found by inspecting something in the villa (code = the 3D object)
-- source = 'confession' -> earned when a suspect breaks in the interrogation room
-- -------------------------------------------------------------
CREATE TABLE clues (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    code         VARCHAR(40)  NOT NULL UNIQUE,      -- short id used by JavaScript / 3D scene
    title        VARCHAR(100) NOT NULL,             -- short name on the clue card
    place        VARCHAR(60)  NOT NULL,             -- where it was found
    observation  VARCHAR(255) NOT NULL,             -- one sharp line in the detective's voice
    clue_text    VARCHAR(255) NOT NULL,             -- what is written in the notebook
    source       ENUM('villa', 'confession') NOT NULL DEFAULT 'villa',
    sort_order   INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- questions: the interrogation at the Giza police station.
-- Each row = one suspect + the one thing he claims.
-- The player either objects with a clue (if it is a lie) or believes him.
--   is_lie = 1 -> the right move is the clue correct_clue_id
--   is_lie = 0 -> the right move is "I believe him" (a red herring)
-- A right move shows reply_text and can give a new clue (reward_clue_id).
-- -------------------------------------------------------------
CREATE TABLE questions (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    suspect_code     VARCHAR(40)  NOT NULL,         -- which 3D person walks in (moramarco, christo...)
    suspect_name     VARCHAR(100) NOT NULL,
    statement        VARCHAR(255) NOT NULL,         -- what the suspect claims
    statement_voice  VARCHAR(40)  NULL,             -- audio file id (assets/audio/voices)
    is_lie           TINYINT(1)   NOT NULL DEFAULT 1,
    correct_clue_id  INT          NULL,
    reply_text       VARCHAR(255) NOT NULL,         -- what he says after the right move
    reply_voice      VARCHAR(40)  NULL,
    reward_clue_id   INT          NULL,
    points           INT          NOT NULL DEFAULT 25,
    sort_order       INT          NOT NULL DEFAULT 0,
    is_active        TINYINT(1)   NOT NULL DEFAULT 1,
    CONSTRAINT fk_q_correct FOREIGN KEY (correct_clue_id) REFERENCES clues(id) ON DELETE SET NULL,
    CONSTRAINT fk_q_reward  FOREIGN KEY (reward_clue_id)  REFERENCES clues(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- contradictions: disputed facts. They have NO correct answer,
-- the player only discovers them (project rule: never "prove" a disputed fact)
-- -------------------------------------------------------------
CREATE TABLE contradictions (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    topic        VARCHAR(100) NOT NULL,
    version_a    VARCHAR(200) NOT NULL,
    source_a     VARCHAR(150) NOT NULL,
    version_b    VARCHAR(200) NOT NULL,
    source_b     VARCHAR(150) NOT NULL,
    is_final_key TINYINT(1)   NOT NULL DEFAULT 0,   -- 1 = this one opens the final scene
    sort_order   INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- ranks: detective rank by final score (editable from the admin panel)
-- -------------------------------------------------------------
CREATE TABLE ranks (
    id        INT AUTO_INCREMENT PRIMARY KEY,
    min_score INT          NOT NULL UNIQUE,
    title     VARCHAR(60)  NOT NULL,
    comment   VARCHAR(200) NOT NULL
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- results: one row per finished game
-- -------------------------------------------------------------
CREATE TABLE results (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    player_name       VARCHAR(50)  NOT NULL,
    score             INT          NOT NULL,
    correct_answers   TINYINT      NOT NULL,
    total_questions   TINYINT      NOT NULL,
    time_left_seconds INT          NOT NULL,
    rank_title        VARCHAR(60)  NOT NULL,
    accused           VARCHAR(40)  NOT NULL,          -- who the player said held the knife
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- admins: login for the admin panel (password stored as password_hash)
-- -------------------------------------------------------------
CREATE TABLE admins (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
