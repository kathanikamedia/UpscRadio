// One place for how prices look on the site: paise in, "₹99" / "₹1,499" / "Free" out.
export const rupees=(paise:unknown)=>{const value=Number(paise)||0;return value>0?"₹"+(value/100).toLocaleString("en-IN"):"Free";};
