import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'DailyPlan — AI Daily Scheduler',
    short_name: 'DailyPlan',
    description: 'Turn your tasks and commitments into a daily schedule.',
    start_url: '/',
    display: 'standalone',
    background_color: '#124d45',
    theme_color: '#124d45',
    icons: [
      {
        src: '/dailyplan-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/dailyplan-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
