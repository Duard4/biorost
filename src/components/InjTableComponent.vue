<template>
    <!-- Desktop: full table -->
    <table v-if="isWideScreen" class="inj-table">
        <thead>
            <tr>
                <th>Обробка</th>
                <th>Препарат</th>
                <th>Рекомендації щодо застосування</th>
                <th>Норма на 1 га/т</th>
            </tr>
        </thead>
        <tbody>
            <template v-for="(treatment, index) in treatments" :key="index">
                <tr>
                    <td :rowspan="treatment.products.length">{{ treatment.name }}</td>
                    <td>{{ treatment.products[0].name }}</td>
                    <td :rowspan="treatment.products.length">{{ treatment.recommendations }}</td>
                    <td>{{ treatment.products[0].rate }}</td>
                </tr>
                <tr v-for="(product, productIndex) in treatment.products.slice(1)" :key="productIndex">
                    <td>{{ product.name }}</td>
                    <td>{{ product.rate }}</td>
                </tr>
            </template>
        </tbody>
    </table>

    <!-- Phones: one stage per row, opens on tap -->
    <ol v-else class="stages">
        <li v-for="(treatment, index) in treatments" :key="index" class="stage"
            :class="{ 'is-open': openIndexes.has(index) }">
            <button type="button" class="stage__head" :aria-expanded="openIndexes.has(index)"
                @click="toggleTreatment(index)">
                <span class="stage__num" aria-hidden="true"></span>
                <!-- The remark in brackets is shown smaller, so names stay short. -->
                <span class="stage__name">{{ split(treatment.name)[0] }}{{ " " }}<small
                        v-if="split(treatment.name)[1]">{{ split(treatment.name)[1] }}</small></span>
                <svg class="stage__chevron" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2"
                        stroke-linecap="round" stroke-linejoin="round" />
                </svg>
            </button>

            <div v-show="openIndexes.has(index)" class="stage__body">
                <p v-if="treatment.recommendations" class="stage__how">{{ treatment.recommendations }}</p>
                <dl class="stage__products">
                    <div class="stage__row stage__row--head">
                        <dt>Препарат</dt>
                        <dd>Норма на 1 га/т</dd>
                    </div>
                    <div v-for="(product, productIndex) in treatment.products" :key="productIndex" class="stage__row">
                        <dt>{{ product.name }}</dt>
                        <dd>{{ product.rate }}</dd>
                    </div>
                </dl>
            </div>
        </li>
    </ol>
</template>

<script>
export default {
    props: {
        treatments: {
            type: Array,
            required: true,
        },
    },
    data() {
        return {
            isWideScreen: window.innerWidth >= 768,
            openIndexes: new Set([0]), // the first stage shows what is inside
        };
    },
    mounted() {
        window.addEventListener('resize', this.checkScreenWidth);
    },
    beforeUnmount() {
        window.removeEventListener('resize', this.checkScreenWidth);
    },
    methods: {
        checkScreenWidth() {
            this.isWideScreen = window.innerWidth >= 768;
        },
        split(name) {
            const match = String(name).match(/^(.+?)\s*(\(.+)$/s);
            return match ? [match[1], match[2]] : [name, ""];
        },
        toggleTreatment(index) {
            const next = new Set(this.openIndexes);
            next.has(index) ? next.delete(index) : next.add(index);
            this.openIndexes = next;
        },
    },
};
</script>
<style scoped>
.inj-table {
    --bg-color: var(--surface);
    --header-bg-color: var(--brand);
    --header-text-color: var(--on-brand);
    --row-bg-color: var(--brand-wash);
    --alt-row-bg-color: var(--surface-sunk);
    --hover-bg-color: color-mix(in oklch, var(--brand) 10%, var(--surface));
    --text-color: var(--ink);
    --border-color: var(--line);
    --treatment-bg-color: var(--brand-wash);
    --treatment-hover-bg-color: color-mix(in oklch, var(--brand) 16%, var(--surface));
    --treatment-text-color: var(--brand-ink);
    font-size: var(--text-base);
}

.inj-table {
    width: 100%;
    border-collapse: collapse;
    background-color: var(--bg-color);
    color: var(--text-color);
    font-family: var(--font-body);
    border-radius: var(--radius-md);
    overflow: hidden;
}

.inj-table thead th {
    background-color: var(--header-bg-color);
    color: var(--header-text-color);
    font-weight: 700;
    text-align: left;
    padding: 14px 12px;
    border-bottom: 2px solid var(--border-color);
}

.inj-table tbody td {
    padding: 10px;
    border-bottom: 1px solid var(--border-color);
}

.inj-table tbody tr:nth-child(even) {
    background-color: var(--alt-row-bg-color);
}

.inj-table tbody tr:hover {
    background-color: var(--hover-bg-color);
}

.inj-table tbody td[rowspan] {
    vertical-align: middle;
    text-align: center;
    background-color: var(--row-bg-color);
}

/* Phones */
.stages {
    list-style: none;
    margin: 0;
    padding: 0;
    counter-reset: stage;
    color: var(--ink);
    font-family: var(--font-body);
}

.stage {
    counter-increment: stage;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-md);
    margin-bottom: 8px;
}

.stage.is-open {
    border-color: var(--brand);
}

.stage__head {
    width: 100%;
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px;
    background: none;
    border: 0;
    cursor: pointer;
    text-align: left;
    font: 600 15px/1.35 var(--font-body);
    color: var(--ink);
}

.stage__num::before {
    content: counter(stage);
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    margin-top: -2px;
    border-radius: 50%;
    background: var(--brand-wash);
    color: var(--brand-ink);
    font-size: 13px;
}

.stage.is-open .stage__num::before {
    background: var(--brand);
    color: var(--on-brand);
}

.stage__name {
    flex: 1;
    min-width: 0;
}

.stage__name small {
    display: block;
    margin-top: 2px;
    font-size: 13px;
    font-weight: 400;
    color: var(--muted);
}

.stage__chevron {
    flex: none;
    width: 20px;
    height: 20px;
    color: var(--brand);
    transition: transform var(--dur, 0.2s) ease;
}

.stage.is-open .stage__chevron {
    transform: rotate(180deg);
}

.stage__body {
    padding: 0 14px 6px;
}

.stage__how {
    margin: 0 0 12px;
    padding: 10px 12px;
    border-radius: var(--radius-sm);
    background: var(--brand-wash);
    font-size: 14px;
    line-height: 1.45;
}

.stage__products {
    margin: 0;
}

.stage__row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding: 10px 0;
    border-top: 1px solid var(--line);
    font-size: 14px;
    line-height: 1.4;
}

.stage__row dd {
    flex: none;
    margin: 0;
    max-width: 45%;
    text-align: right;
    font-weight: 700;
    color: var(--brand-ink);
}

.stage__row--head {
    border-top: 0;
    padding: 0 0 6px;
    font-size: 12px;
    color: var(--muted);
}

.stage__row--head dd {
    max-width: none;
    font-weight: 400;
    color: var(--muted);
}

@media (prefers-reduced-motion: reduce) {
    .stage__chevron {
        transition: none;
    }
}
</style>
