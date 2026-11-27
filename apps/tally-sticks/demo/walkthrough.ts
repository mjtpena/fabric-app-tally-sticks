import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  appId: 'tally-sticks',
  title: 'Tally Sticks',
  scenes: [
    {
      id: 'step-1',
      say: ['Instead of a flat variance spreadsheet, every cost centre sits as a split hazelwood tally stick in winter light.'],
      run: async (h) => {
        await h.goto('/');
        await h.pause(1200);
      },
    },
    {
      id: 'step-2',
      say: ['The top half is the budget stock; the bottom half is the actual foil. Overspend slides the foil right, opening a stepped variance gap.'],
      run: async (h) => {
        await h.pause(1000);
      },
    },
    {
      id: 'step-3',
      say: ['Switching to Price vs volume highlights the exact driver segments inside each split gap.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Price vs volume' }));
      },
    },
    {
      id: 'step-4',
      say: ['The Materiality lens isolates cost centres that crossed the 5% or $2,000 threshold.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Materiality' }));
      },
    },
    {
      id: 'step-5',
      say: ['Today’s panel ranks the largest unexplained variances, recurring forecast padding, and favourable offsets.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('button', { name: /Unexplained:/ }).first());
      },
    },
    {
      id: 'step-6',
      say: ['Focusing a stick opens its exact price, volume, and mix split.'],
      run: async (h) => {
        await h.pause(1000);
      },
    },
    {
      id: 'step-7',
      say: ['View-as switches between the Finance lead’s full rack and a Cost-centre owner’s sticks.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: /View as/i }).getByRole('radio', { name: 'Cost-centre owner' }));
      },
    },
    {
      id: 'step-8',
      say: ['Switching back to Finance lead restores all twelve cost centres.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: /View as/i }).getByRole('radio', { name: 'Finance lead' }));
      },
    },
    {
      id: 'step-9',
      say: ['List view shows the variance bridge table with the exact same numbers for the selected month.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radio', { name: 'List' }));
      },
    },
    {
      id: 'step-10',
      say: ['Survey breaks down every line item so price + pure volume + mix reconciles to the cent.'],
      run: async (h) => {
        await h.goto('/survey');
        await h.pause(1000);
      },
    },
    {
      id: 'step-11',
      say: ['Cargo manifest imports actuals CSV rows and flags unknown codes or malformed months.'],
      run: async (h) => {
        await h.goto('/manifest');
        await h.pause(1000);
      },
    },
    {
      id: 'step-12',
      say: ['Harbour master records the variance notes required for every material month.'],
      run: async (h) => {
        await h.goto('/harbour');
        await h.pause(1000);
      },
    },
    {
      id: 'step-13',
      say: ['Reforecast tracks MAPE and flags four or more consecutive months of positive bias as padding.'],
      run: async (h) => {
        await h.goto('/reforecast');
        await h.pause(1000);
      },
    },
    {
      id: 'step-14',
      say: ['And Post-voyage report prints the full-year decomposition and Q4 run-rate exit gap.'],
      run: async (h) => {
        await h.goto('/report');
        await h.pause(1000);
      },
    },
  ],
};
