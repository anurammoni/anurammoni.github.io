// d3.select('h1').style('color', 'red')
//  .attr('class', 'heading')
//  .text('I can manipulate text in here');

const dateInput = document.querySelector('input[type="date"]');
// dateControl.value = "2017-06-01";
dateInput.addEventListener('change', (event) => {
  console.log(dateInput.value); // prints "2017-06-01"
  console.log(dateInput.valueAsNumber); // prints 1496275200000, a JavaScript timestamp (ms)

const now = Date.now();
const age = (now - dateInput.valueAsNumber);
const ageDays = Math.round(age / (1000 * 60 * 60 * 24));

console.log(ageDays + " days elapsed");
});



let height=3000, width=window.innerWidth*0.98, legend=100;

const svg = d3.select("#tree")
    .attr("width", width)
    .attr("height", height);

// const color = d3.scaleOrdinal(d3.interpolatePlasma[10]);
const color = d3.scaleSequential(d3.interpolateLab("purple", "orange"));
d3.csv("cellinfo.csv").then(data => {

    // console.log(data);

    // let hierarchy = d3.hierarchy(data)
    //     .sum(d => d.sold);

    // let treemap = d3.treemap()
    //     .size([width, height - legend])
    //     .paddingInner(5)(hierarchy);

    // console.log(treemap);
 const root = d3.stratify()
    .id(function(d) { return d.cellName; })   // Name of the entity (column name is name in csv)
    .parentId(function(d) { return d.parent; })   // Name of the parent (column name is parent in csv)
    (data);
  root.sum(function(d) { return +d.cellCount })   // Compute the numeric value for each entity
color.domain([0, d3.max(root.leaves(), d => d.cellCount)]);
  // Then d3.treemap computes the position of each element of the hierarchy
  // The coordinates are added to the root object above
  d3.treemap()
    .size([width, height])
    .paddingInner(4)    
    .paddingOuter(0)
    .round(true)
    (root)

console.log(root.leaves())
  // use this information to add rectangles:
  svg
    .selectAll("rect")
    .data(root.leaves())
    .enter()
    .append("rect")
      .attr('x', function (d) { return d.x0; })
      .attr('y', function (d) { return d.y0; })
      .attr('width', function (d) { return d.x1 - d.x0; })
      .attr('height', function (d) { return d.y1 - d.y0; })
      .style("stroke", "red")
      .style("fill", "gray")
  // and to add the text labels
  svg
    .selectAll("text")
    .data(root.leaves())
    .enter()
    // .append("text")
    //   .attr("x", function(d){ return d.x0+10})    // +10 to adjust position (more right)
    //   .attr("y", function(d){ return d.y0+20})    // +20 to adjust position (lower)
    //   .text(function(d){ return d.data.cellName})
    //   .attr("font-size", "15px")
    //   .attr("fill", "yellow")


});