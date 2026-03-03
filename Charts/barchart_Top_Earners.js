
// NEW: ITS A BOXPLOT NOT A BAR CHART ;)

function drawBarChart_TopEarners(svgElement, containerWidth, containerHeight) {
    // Clear existing chart if any
    svgElement.selectAll("*").remove();
    
    // Define margins and dimensions
    const margin = { top: 50, right: 120, bottom: 50, left: 200 };
    const width = containerWidth - margin.left - margin.right;
    const height = containerHeight - margin.top - margin.bottom;
    
    // Create chart group
    const chartGroup = svgElement.append("g")
        .attr("transform", `translate(${margin.left}, ${margin.top})`);
    
    // Create tooltip
    const tooltip = d3.select("#tooltip")
        .style("opacity", 0);
    
    // Load data
    d3.json("../data/d3_kununu_Salaries_top_avg_earners.json", function(error, data) {
        if (error) {
            console.error("Error loading data:", error);
            chartGroup.append("text").text("Error loading data.").attr("x", 10).attr("y", 20).attr("fill", "red");
            return;
        }
        
        // Extract data from the JSON structure
        // First array element contains average salaries
        const avgSalaries = data[0];
        // Second array element contains minimum salaries
        const minSalaries = data[1];
        // Third array element contains maximum salaries
        const maxSalaries = data[2];
        
        // Convert the object into an array of objects for easier D3 handling
        const jobTitles = Object.keys(avgSalaries);
        const salaryData = jobTitles.map(job => {
            return {
                job: formatJobTitle(job),
                average: avgSalaries[job],
                minimum: minSalaries[job],
                maximum: maxSalaries[job]
            };
        });
        
        // Sort data by average salary (descending)
        salaryData.sort((a, b) => b.average - a.average);
        
        // Create scales
        const xScale = d3.scaleLinear()
            .domain([0, d3.max(salaryData, d => d.maximum)])
            .range([0, width]);
            
        const yScale = d3.scaleBand()
            .domain(salaryData.map(d => d.job))
            .range([0, height])
            .padding(0.2);
            
        // Color scale - using a blue scale for consistency with other charts
        const colorScale = d3.scaleLinear()
            .domain([d3.min(salaryData, d => d.average), d3.max(salaryData, d => d.average)])
            .range(["#74add1", "#08519c"]);
        
        // Draw axes
        // X-axis
        const xAxis = d3.axisBottom(xScale)
            .tickFormat(d => d3.format(",.0f")(d) + " CHF")
            .ticks(5);
            
        chartGroup.append("g")
            .attr("class", "x-axis")
            .attr("transform", `translate(0, ${height})`)
            .call(xAxis);
            
        // X-axis label
        chartGroup.append("text")
            .attr("class", "axis-label")
            .attr("x", width / 2)
            .attr("y", height + 40)
            .attr("text-anchor", "middle")
            .text("Gehalt (CHF)");
            
        // Y-axis
        const yAxis = d3.axisLeft(yScale);
        
        chartGroup.append("g")
            .attr("class", "y-axis")
            .call(yAxis);
        
        // Draw grid lines
        chartGroup.append("g")
            .attr("class", "grid")
            .selectAll("line.vertical")
            .data(xScale.ticks(5))
            .enter()
            .append("line")
            .attr("class", "vertical")
            .attr("x1", d => xScale(d))
            .attr("x2", d => xScale(d))
            .attr("y1", 0)
            .attr("y2", height)
            .attr("stroke", "#e0e0e0")
            .attr("stroke-width", 0.5);
        
        // Draw boxplot rectangles
        const boxHeight = yScale.bandwidth() * 0.6;
        
        // Create boxplot groups
        const boxplots = chartGroup.selectAll(".boxplot")
            .data(salaryData)
            .enter()
            .append("g")
            .attr("class", "boxplot")
            .attr("transform", d => `translate(0, ${yScale(d.job) + yScale.bandwidth()/2 - boxHeight/2})`)
            .on("mouseover", function(d) {
                // Highlight boxplot on hover
                d3.select(this).select("rect")
                    .transition()
                    .duration(150)
                    .attr("opacity", 0.8)
                    .attr("stroke-width", 1.5);
                
                // Show tooltip
                tooltip.transition()
                    .duration(200)
                    .style("opacity", 0.9);
                
                tooltip.html(`
                    <strong>${d.job}</strong><br/>
                    Durchschnitt: ${d.average.toLocaleString('de-CH')} CHF<br/>
                    Minimum: ${d.minimum.toLocaleString('de-CH')} CHF<br/>
                    Maximum: ${d.maximum.toLocaleString('de-CH')} CHF
                `)
                    .style("left", (d3.event.pageX + 10) + "px")
                    .style("top", (d3.event.pageY - 28) + "px");
            })
            .on("mouseout", function() {
                // Restore box style on mouseout
                d3.select(this).select("rect")
                    .transition()
                    .duration(150)
                    .attr("opacity", 0.6)
                    .attr("stroke-width", 1);
                
                // Hide tooltip
                tooltip.transition()
                    .duration(500)
                    .style("opacity", 0);
            });
        
        // Add rectangles representing min to max range
        boxplots.append("rect")
            .attr("x", d => xScale(d.minimum))
            .attr("width", d => xScale(d.maximum) - xScale(d.minimum))
            .attr("height", boxHeight)
            .attr("fill", d => colorScale(d.average))
            .attr("opacity", 0.6)
            .attr("stroke", "#333")
            .attr("stroke-width", 1);
            
        // Add median/average line
        boxplots.append("line")
            .attr("x1", d => xScale(d.average))
            .attr("x2", d => xScale(d.average))
            .attr("y1", -3)  // Extend above the box
            .attr("y2", boxHeight + 3)  // Extend below the box
            .attr("stroke", "#000")
            .attr("stroke-width", 5)  // Thicker line
            .attr("opacity", 0);
        
        // Animate median line appearance
        boxplots.select("line")
            .transition()
            .duration(800)
            .delay((d, i) => i * 40 + 400)
            .attr("opacity", 1);
            
        // Add whiskers (already represented by the box itself in this case)
        
        // Add average salary labels
        const salaryLabels = chartGroup.selectAll(".salary-label")
            .data(salaryData)
            .enter()
            .append("text")
            .attr("class", "salary-label")
            .attr("x", d => xScale(d.average) + 5)
            .attr("y", d => yScale(d.job) + yScale.bandwidth() / 2 + 4)
            .attr("font-size", "10px")
            .attr("fill", "#333")
            .style("opacity", 0)
            .text(d => d3.format(",.0f")(d.average) + " CHF");
        
        // Animate labels appearing
        salaryLabels.transition()
            .duration(800)
            .delay((d, i) => i * 40 + 300)
            .style("opacity", 1);
            
        // Add chart title
        chartGroup.append("text")
            .attr("class", "chart-title")
            .attr("x", width / 2)
            .attr("y", -20)
            .attr("text-anchor", "middle")
            .attr("font-size", "18px")
            .attr("font-weight", "bold")
            .text("Top 15 Jobs nach Durchschnittsgehalt");
            
        // Add minimum markers
        chartGroup.selectAll(".min-marker")
            .data(salaryData)
            .enter()
            .append("line")
            .attr("class", "min-marker")
            .attr("x1", d => xScale(d.minimum))
            .attr("x2", d => xScale(d.minimum))
            .attr("y1", d => yScale(d.job) + yScale.bandwidth()/2 - boxHeight/2 - 3)
            .attr("y2", d => yScale(d.job) + yScale.bandwidth()/2 + boxHeight/2 + 3)
            .attr("stroke", "#333")
            .attr("stroke-width", 1.5);
            
        // Add maximum markers
        chartGroup.selectAll(".max-marker")
            .data(salaryData)
            .enter()
            .append("line")
            .attr("class", "max-marker")
            .attr("x1", d => xScale(d.maximum))
            .attr("x2", d => xScale(d.maximum))
            .attr("y1", d => yScale(d.job) + yScale.bandwidth()/2 - boxHeight/2 - 3)
            .attr("y2", d => yScale(d.job) + yScale.bandwidth()/2 + boxHeight/2 + 3)
            .attr("stroke", "#333")
            .attr("stroke-width", 1.5);
            
        // Add legend below the chart
        const legendX = width / 2 - 100;  // Centered below the chart
        const legendY = height + 25;      // Below the x-axis
        
    //     // Legend container
    //     const legend = chartGroup.append("g")
    //         .attr("class", "legend")
    //         .attr("transform", `translate(${legendX}, ${legendY})`);
            
    //     // Legend box
    //     legend.append("rect")
    //         .attr("x", 0)
    //         .attr("y", 0)
    //         .attr("width", 15)
    //         .attr("height", 15)
    //         .attr("fill", colorScale(d3.median(salaryData, d => d.average)))
    //         .attr("opacity", 0.6)
    //         .attr("stroke", "#333")
    //         .attr("stroke-width", 1);
            
    //     legend.append("line")
    //         .attr("x1", 7.5)
    //         .attr("x2", 7.5)
    //         .attr("y1", 0)
    //         .attr("y2", 15)
    //         .attr("stroke", "#000")
    //         .attr("stroke-width", 2);
            
    //     legend.append("text")
    //         .attr("x", 20)
    //         .attr("y", 12)
    //         .attr("font-size", "11px")
    //         .text("Gehaltsbereich mit Durchschnitt");
});
    
    // Helper function to format job titles
    function formatJobTitle(title) {
        // Replace hyphens with spaces and capitalize words
        return title
            .split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }
}
