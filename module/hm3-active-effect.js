// This file is part of HeroicLands.
// Copyright (c) 2024-2027 Tom Rodriguez ("Toasty") — <toasty@heroiclands.org>
// SPDX-License-Identifier: GPL-3.0-or-later

import { HM3ActiveEffectConfig } from "./hm3-active-effect-config.js";

export class HM3ActiveEffect extends ActiveEffect {
    constructor(...args) {
        super(...args);
    }

    static create(...args) {
        return new HM3ActiveEffect(...args);
    }
}
