const path = require("path");
const fs = require("fs");
const Gallery = require("../models/gallery.js");

async function setGalleryForm(req, res) {
  if (req.body.uploaded == true) {
    const gallery = await Gallery.findByIdAndUpdate(req.params.id, {
      img: req.body.filename,
    }).then((gallIs) => {
      if (gallIs.img && gallIs.img !== "/adminAvt/defaultAvt.png") {
        try {
          const imagePath = path.join(__dirname, "../assets", gallIs.img); // Adjust based on your storage setup
          // Delete the image file
          fs.unlink(imagePath, (err) => {
            if (err) {
              console.error("Error deleting image:", err);
            } else {
              console.log("Image deleted successfully");
            }
          });
        } catch (err) {
          console.log(err);
        }
      }
    });
    res.redirect("/stcolumbus/jaj/ekdara/admin#gallery");
  } else {
    try {
      const imagePath = path.join(
        __dirname,
        "../assets/galleryAvt",
        req.body.filename
      ); // Adjust based on your storage setup

      // Delete the image file
      fs.unlink(imagePath, (err) => {
        if (err) {
          console.error("Error deleting image:", err);
        } else {
          console.log("Image deleted successfully");
        }
      });
      res.redirect(`/home/galleryUpdate/${req.params.id}`);
    } catch (err) {
      res.redirect(`/home/galleryUpdate/${req.params.id}`);
    }
  }
}

async function setGalleryFormDet(req, res) {
  const galleryIs = await Gallery.findById(req.params.id);
<<<<<<< HEAD
  const title = req.body.title !== undefined ? String(req.body.title) : galleryIs.title;
  if ([...title].length > 150) return res.status(400).send("Gallery title must be 150 characters or fewer.");
=======
  const title = req.body.title || galleryIs.title;
>>>>>>> origin/main

  const newData = {
    title,
  };
  const data = await Gallery.findByIdAndUpdate(
    req.params.id,
    { ...newData },
<<<<<<< HEAD
    { new: true, runValidators: true }
=======
    { new: true }
>>>>>>> origin/main
  );
  res.redirect("/stcolumbus/jaj/ekdara/admin#gallery");
}
// ==============================================================================================
async function handelNewGallery(req, res) {
  if (req.query && req.query.title && req.query.date) {
    res.render("newGallery.ejs", {
      date: req.query.date,
      title: req.query.title,
    });
  } else {
    res.render("newGallery.ejs", { date: undefined, title: undefined });
  }
}

async function handelNewGalleryForm(req, res) {
  if (req.body.uploaded) {
    const { title, EventDate, filename } = req.body;
<<<<<<< HEAD
    if (typeof title !== "string" || [...title].length > 150) return res.status(400).send("Gallery title is required and must be 150 characters or fewer.");
=======
>>>>>>> origin/main
    const newGal = await Gallery.create({
      title,
      EventDate,
      img: filename,
    });
    // console.log(newGal);
    return res.redirect("/stcolumbus/jaj/ekdara/admin#gallery");
  } else {
    try {
      const imagePath = path.join(
        __dirname,
        "../assets/galleryAvt",
        req.body.filename
      ); // Adjust based on your storage setup

      // Delete the image file
      fs.unlink(imagePath, (err) => {
        if (err) {
          console.error("Error deleting image:", err);
        } else {
          console.log("Image deleted successfully");
        }
      });
      res.redirect(`/home/gallery/new`);
    } catch (err) {
      res.redirect(`/home/gallery/new`);
    }
  }
}
module.exports = {
  setGalleryForm,
  setGalleryFormDet,
  handelNewGallery,
  handelNewGalleryForm,
};
