/* Settings the IT team fills in. Do not put passwords or secret keys here: this file is public. */
window.SRICHAKRA = {
  /* Address that receives the Contact, EPR and Careers forms (HTTP POST, multipart/form-data). Empty = form not active. */
  formEndpoint: 'https://srichakra-pvr-website.ays1.workers.dev/api/submit',

  /* Product downloads. false = PDFs open directly. true = visitor gives details and an emailed code first.
     Only set true once the two addresses below work. */
  downloadGate: false,
  codeSendUrl: '',    /* POST JSON {full_name, company, email, mobile, marketing, document} -> 2xx when the code has been emailed */
  codeVerifyUrl: ''   /* POST JSON {email, code, document} -> 2xx when the code is right */
};
