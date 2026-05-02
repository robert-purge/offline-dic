import './globals.css'

export const metadata = {
  title: 'ܐܬܘܪܝܐ Dictionary',
  description: 'Assyrian · English · Arabic · Farsi multilingual dictionary',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Amiri&display=swap"
        />
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        <img
          src="https://upload.wikimedia.org/wikipedia/commons/e/ef/Flag_of_the_Assyrians.svg"
          alt=""
          aria-hidden="true"
          className="flag-watermark"
        />
        <div className="site-content">{children}</div>
      </body>
    </html>
  )
}
