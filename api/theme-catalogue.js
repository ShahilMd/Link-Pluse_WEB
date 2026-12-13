import identity from "./identity.js";

export default function themeCatalogue(req, res) {
  req.url = "/api/public/themes";
  return identity(req, res);
}
