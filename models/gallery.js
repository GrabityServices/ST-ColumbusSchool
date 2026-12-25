const moment = require("moment");
const mongoose = require("mongoose");

const gallerySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      validate: { validator: value => typeof value === "string" && [...value].length <= 150, message: "Gallery title cannot exceed 150 characters" },
    },
    img: {
      type: String,
      default: "/adminAvt/defaultAvt.png",
    },
    EventDate: {
      type: String,
      default: () => moment().format("YYYY-MM-DD"),
    },
  },
  { timestamps: true }
);

const Gallery = mongoose.model("gallery", gallerySchema);


module.exports = Gallery;
