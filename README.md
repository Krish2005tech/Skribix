<div align="center">
  <img src="https://raw.githubusercontent.com/Krish2005tech/Skribix/main/skribixlogo.png" alt="Skribix logo" width="250">
  <p><b>Draw something, and Skribix guesses what it is.</b></p>
  <p><a href="https://sketch.krish.codes"><b>Try the live demo</b></a></p>
  <img src="https://raw.githubusercontent.com/Krish2005tech/Skribix/main/web%20page/Skribix_web.png" alt="A laptop sketched on the Skribix canvas, with the prediction Laptop beside it" width="650">
</div>

## What it does

Skribix recognises simple hand-drawn outlines. We built several feature extraction methods and models, compared them on the same sketches, and put one behind a web drawing tool.

The demo knows 15 objects: airplane, book, cup, envelope, fan, fork, hat, key, laptop, leaf, moon, pizza, t-shirt, traffic light and wineglass.

## Results

The best test accuracy for each approach:

| Dataset | Features | Best model | Test accuracy |
|---|---|---|---|
| 250 classes, 20,000 sketches | S-HOG | PCA + Naive Bayes | 55.00% |
| 15 classes, 1,200 sketches | Visual words, hard assignment | K-Means + SVM | 78.75% |
| 15 classes, 1,200 sketches | Visual words, soft assignment | K-Means + SVM | 81.25% |
| 15 classes, 1,200 sketches | **Edge detection** | **K-Means + SVM** | **84.16%** |
| 15 classes, 1,200 sketches | Augmented images | CNN | 73.67% |

Going from 250 classes to 15 helped most. With only 80 sketches per class, hand-made features beat the CNN. Several models scored 100% in training, a clear sign of overfitting.

More detail is in the [models summary](https://github.com/Krish2005tech/Skribix/blob/main/Skribix_Models_Summary.pdf).

## How the demo works

1. You draw on a canvas in the React app.
2. The drawing is sent to a Flask API as an image.
3. The API resizes it to 128×128, inverts it and passes it to a CNN trained on the 15 classes.
4. The predicted label is shown beside the canvas.

## Run it locally

The [`deploy-minimal`](https://github.com/Krish2005tech/Skribix/tree/deploy-minimal) branch has only the app, without the notebooks and datasets. You need Python 3.9 to 3.12 and Node.js.

> **The trained model is not in the repository.** `best_ann_model_4.h5` is about 210 MB, which is over GitHub's file limit. Train it with [`improved_cnn.ipynb`](https://github.com/Krish2005tech/Skribix/blob/main/skribix_v2/best%20model/improved_cnn.ipynb) and put it in `backend_api/`.

```bash
git clone --single-branch -b deploy-minimal https://github.com/Krish2005tech/Skribix.git
cd Skribix
```

**Backend**, on http://localhost:7001:

```bash
cd backend_api
pip install -r requirements.txt
python api.py
```

**Frontend**, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

## What is in this branch

| Folder | Contents |
|---|---|
| `skribix_v1/` | Notebooks for the 250-class version |
| `skribix_v2/` | Notebooks, features and sketches for the 15-class version |
| `backend_api/` | Flask prediction API |
| `frontend/` | React drawing tool |
| `web page/` | Project page with the full results |

The [`main`](https://github.com/Krish2005tech/Skribix/tree/main) branch has the presentation as well.

## Dataset

The sketches come from [How Do Humans Sketch Objects?](https://doi.org/10.1145/2185520.2185540) by Eitz, Hays and Alexa (SIGGRAPH 2012). It has 250 classes with 80 sketches each. The 15 classes we picked are in `skribix_v2/sketches/`.

## Team

[Sahil](https://github.com/Sahil-1918912) · [Anshit](https://github.com/Anshit2005) · [Krish](https://github.com/Krish2005tech) · [Sarah](https://github.com/sarahfatima1205) · [Yashraj](https://github.com/Rathodyashraj)

## License

[MIT](LICENSE)
