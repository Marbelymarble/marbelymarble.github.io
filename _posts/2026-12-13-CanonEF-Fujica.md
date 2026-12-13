---
layout: post
title: Adapting a Fujinon Lens to Canon EF
---
So recently I've been getting into photography again. And because I am me and I cannot have stuff without touching it to modify it... I've been adapting quite a lot of lenses to other mounts. This post shows my usual process with a Fujinon 50mm f/1.9 as an example.

I originally bought the lens to be used with my Fujica AX-5, but that camera is in repair hell due to a broken PCB that I need to find the right donor for.

## Flange Distance
Flange distance is a huge one, and here we run into an issue on this particular lens. The distance between the lens mount and the sensor or film needs to be set per the standard of the lens's mounting system. For Fuji X mount, that is 43.5mm. For Canon EF mount, that is 44mm.

**Oopsie...**

Well, let's just make an adapter to Canon EF that's ***as short as possible*** and then hope that we can get the correct optical adjustments within the lens with some shims.

## Mount Design
Usually I design adapters for Micro Four Thirds cameras, which have a much shorter flange distance due to being mirrorless cameras (no mirror between lens and sensor = less space needed for the optics assembly = a much shorter flange distance). This allows me to take the original lens mount and a Micro Four Thirds mount and basically just add a cylinder with the correct distance in between.

> For the Fujinon lens, my delta is 0mm (actually -0.5mm), so it's gonna have to be a mount replacement instead of an adapter.

![Lens](/images/CanonEF-Fujica/Lens.jpeg)

![Lens with flange detached](/images/CanonEF-Fujica/lenswithbottom.jpeg)


I luckily found a [Canon EF .step file on Printables](https://www.printables.com/model/1440177-m42-thread-to-canon-ef-mount-adaptor-with-aperture/files), which I edited in Solidcraft. It's made to print flat on the print surface and uses an extra ring to get the distance for the aperture right instead of using supports on the whole underside. This is preferable for precision and, once again, for getting the flange distance right.

> The camera's aperture control lever is fixed in place by a little slot in the adapter. Another slot leaves room for the aperture control ring tab. This way, I won't have to permanently modify the lens and can convert it back to Fuji mount whenever I want.

The outer diameter of the lens is actually too small to interface correctly with the locking pin of the Canon EF mount so... we are just going with a friction fit and hoping for the best^^. I've done this a few times with printed adapters and usually the lenses are plenty secure^^.

The final mount in Solidcraft looks like this:

![Solidcraft model](/images/CanonEF-Fujica/MountCAD.png)

## Testing
After assembling the lens and mounting it on a digital EF camera, we have to get infinity focus. From my experience with other lenses, I know that usually it's easiest to pull the rear element a bit closer to the sensor. I printed some rings onto standard A4 paper and cut out some shims to fit under the element. (Most lenses will actually have an adjustable rear element. This Fujinon lens sadly does need shims.)
Two paper rings get me very close to perfect infinity focus, plenty good enough for my photography, especially since I rarely shoot wide open at f/1.9. Mounting works well with a tight press fit for the bayonet, at least for now.

## Tips for your own conversions
- Make sure that there is clearance within the camera body. Sometimes the lens elements can move dangerously close to mirrors / internal assemblies.

- Get a test model printing first, then run the final design. Flange distance is a tricky thing, especially with the not-so-perfect process of 3D printing. I usually print prototypes in ABS and the final part in PAHT-CF.

- If you think you might adapt more lenses in the future, get a repository of trusted bayonets / mounts going. Most mounting systems have no public official dimensions, so they're all reverse-engineered by ***someone*** on the internet, with varying quality.

- Crop factor: Let's say I want a 50mm lens on my Micro Four Thirds camera. The sensor diagonal of MFT is half of full frame, so photos will have a 2x crop on full-frame lenses. Focal distance is always given in relation to full-frame sensors, so a 50mm lens would actually look more like a 100mm lens on MFT. Pay attention to that when choosing your project lens.

## Conclusion
The lens works, focuses well, and aperture control is also functional.
You can [check out the design on Printables](https://www.printables.com/model/1955402-ef-conversion-for-50mm-f19-fujinon).
I haven't been very active or outgoing due to lots of personal mental health reasons. Photography has gotten me back into projects AND going outside and seeing the world in ways I haven't in years. I can wholeheartedly recommend it if you're looking to get out more and to find more beauty in places you already know.

Here's the lens on my EOS 50E. Photos will probably be shared on my photography page or Flickr... it's film tho, so it might take a while^^.

![EOS 50E with 50mm Fujinon](/images/CanonEF-Fujica/lensoncamera.jpeg)
