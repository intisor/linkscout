// Central source of truth for DOM selectors with fallbacks.
window.SELECTORS = window.SELECTORS || {
  basicProfile: {
    name: ["h1"],
    headline: [
      "div.text-body-medium.break-words",
      ".pv-text-details__left-panel .text-body-medium",
      "main .text-body-medium"
    ],
    location: [
      "span.text-body-small.inline.t-black--light.break-words",
      ".pv-text-details__left-panel .text-body-small.inline",
      "main .text-body-small.inline"
    ],
    about: [
      "section[data-view-name='profile-card'] div.inline-show-more-text--is-collapsed > span[aria-hidden='true']",
      "#about ~ .display-flex span[aria-hidden='true']",
      "section#about ~ div .inline-show-more-text span[aria-hidden='true']"
    ],
    photo_url: [
      "div.pv-top-card__non-self-photo-wrapper img",
      ".pv-top-card-profile-picture__image",
      "img.pv-top-card-profile-picture__image"
    ]
  },
  experience: {
    section: [
      "section:has(#experience)",
      "section[data-view-name='profile-card']:has(#experience)"
    ],
    item: [
      "ul.pvs-list > li",
      "div > ul > li"
    ],
    jobTitle: [
      "div.t-bold span[aria-hidden='true']",
      "span.mr1.t-bold span[aria-hidden='true']"
    ],
    companyAndType: [
      "span.t-14.t-normal > span[aria-hidden='true']",
      "span.t-14.t-normal.t-black--light span[aria-hidden='true']"
    ],
    multiRole: {
      companyName: [
        "div > a.optional-action-target-wrapper span[aria-hidden='true']",
        "a.optional-action-target-wrapper span[aria-hidden='true']"
      ],
      subRoleTitle: [
        "ul li div.t-bold span[aria-hidden='true']",
        "ul li span.mr1.t-bold span[aria-hidden='true']"
      ]
    }
  }
};
