import Head from "next/head";

const site = "https://www.redrobotstudios.com";

// title, description, canonical url and social card for one page.
// x reads the og tags, so only twitter:card and the handle are set for it.
const Meta = ({ title, description, path }) => {
  const url = `${site}${path}`;

  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Red Robot Studios" />
      <meta property="og:locale" content="en_GB" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={`${site}/images/og.jpg`} />
      <meta property="og:image:type" content="image/jpeg" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta
        property="og:image:alt"
        content="Andrew Gleave in black and white beside the Red Robot Studios logo"
      />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:creator" content="@andrewgleave" />
    </Head>
  );
};

export default Meta;
